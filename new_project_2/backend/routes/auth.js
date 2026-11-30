const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { isDbConnected, getStore } = require('../config/db');
const { JWT_SECRET, requireAuth, getEffectiveRole } = require('../middleware/auth');
const passportTypes = new Set(['', 'ordinary', 'diplomatic', 'official', 'service', 'emergency', 'other']);
const accountTypes = new Set(['user', 'admin']);

const requestedAccountType = (value) => {
    const type = value === undefined ? 'user' : value;
    return accountTypes.has(type) ? type : null;
};

const getAccountTypeError = (accountType, user) => {
    const isAdmin = getEffectiveRole(user) === 'compliance_admin';
    if (accountType === 'admin' && !isAdmin) {
        return 'This account is not authorized for administrator access.';
    }
    if (accountType === 'user' && isAdmin) {
        return 'This account has administrator access. Select Administrator to continue.';
    }
    return null;
};

const parseDateInput = (value) => {
    if (value === '') return { valid: true, date: null };
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return { valid: false, date: null };
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        return { valid: false, date: null };
    }

    return { valid: true, date };
};

const createSessionToken = (user) => {
    return jwt.sign(
        {
            id: user._id.toString(),
            email: user.email,
            role: getEffectiveRole(user),
            name: user.name
        },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
};

const sanitizeUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: getEffectiveRole(user),
    institution: user.institution,
    preferredLanguage: user.preferredLanguage,
    languageName: user.languageName,
    voiceEnabled: user.voiceEnabled,
    voiceSpeed: user.voiceSpeed,
    autoSpeak: user.autoSpeak,
    visaType: user.visaType || '',
    visaValidFrom: user.visaValidFrom || null,
    visaValidUntil: user.visaValidUntil || null,
    passportType: user.passportType || '',
    passportValidUntil: user.passportValidUntil || null,
    createdAt: user.createdAt
});

router.get('/google/config', (req, res) => {
    return res.json({ clientId: process.env.GOOGLE_CLIENT_ID || null });
});

router.post('/google', async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const credential = req.body.credential;
    const accountType = requestedAccountType(req.body.accountType);

    if (!accountType) {
        return res.status(400).json({ success: false, error: 'Select a valid account type.' });
    }

    if (!clientId) {
        return res.status(503).json({
            success: false,
            error: 'Google sign-in is not configured. Set GOOGLE_CLIENT_ID on the server.'
        });
    }

    if (typeof credential !== 'string' || !credential) {
        return res.status(400).json({ success: false, error: 'A Google credential is required.' });
    }

    let googleUser;
    try {
        const ticket = await new OAuth2Client(clientId).verifyIdToken({
            idToken: credential,
            audience: clientId
        });
        googleUser = ticket.getPayload();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Google credential is invalid or expired.' });
    }

    if (!googleUser || !googleUser.sub || !googleUser.email || googleUser.email_verified !== true) {
        return res.status(401).json({ success: false, error: 'A verified Google email is required.' });
    }

    try {
        const email = googleUser.email.trim().toLowerCase();
        let user;

        if (isDbConnected()) {
            user = await User.findOne({ email });
        } else {
            user = (getStore().users || []).find(item => item.email === email);
        }

        const accountTypeError = getAccountTypeError(
            accountType,
            user || { email, role: 'student' }
        );
        if (accountTypeError) {
            return res.status(403).json({ success: false, error: accountTypeError });
        }

        if (!user) {
            const userData = {
                name: googleUser.name || email.split('@')[0],
                email,
                passwordHash: '',
                role: 'student',
                institution: 'University Global Services',
                preferredLanguage: 'en-IN',
                languageName: 'English',
                voiceEnabled: true,
                voiceSpeed: 1.0,
                autoSpeak: true
            };

            if (isDbConnected()) {
                user = await User.create(userData);
            } else {
                user = {
                    ...userData,
                    _id: `usr-google-${Date.now()}`,
                    createdAt: new Date()
                };
                getStore().users.unshift(user);
            }
        }

        const token = createSessionToken(user);
        return res.json({
            success: true,
            token,
            user: sanitizeUser(user),
            message: 'Google sign-in successful.'
        });
    } catch (error) {
        console.error('Google login error:', error);
        return res.status(500).json({ success: false, error: 'Google sign-in failed.' });
    }
});

const ensureDemoUser = async () => {
    const demoEmail = 'student@visai.com';

    if (!isDbConnected()) {
        const store = getStore();
        const existing = (store.users || []).find(user => user.email === demoEmail.toLowerCase());
        if (!existing) {
            const passwordHash = await bcrypt.hash('demo123', 10);
            store.users.unshift({
                _id: 'usr-demo-access',
                name: 'Demo Student',
                email: demoEmail,
                passwordHash,
                role: 'student',
                institution: 'Global University',
                preferredLanguage: 'en-IN',
                languageName: 'English',
                voiceEnabled: true,
                voiceSpeed: 1.0,
                autoSpeak: true,
                createdAt: new Date()
            });
        }
        return;
    }

    const existing = await User.findOne({ email: demoEmail.toLowerCase() });
    if (!existing) {
        const passwordHash = await bcrypt.hash('demo123', 10);
        await User.create({
            name: 'Demo Student',
            email: demoEmail,
            passwordHash,
            role: 'student',
            institution: 'Global University',
            preferredLanguage: 'en-IN',
            languageName: 'English',
            voiceEnabled: true,
            voiceSpeed: 1.0,
            autoSpeak: true
        });
    }
};

router.post('/register', async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        const accountType = requestedAccountType(req.body.accountType);

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, error: 'Name, email, and password are required.' });
        }

        if (!accountType) {
            return res.status(400).json({ success: false, error: 'Select a valid account type.' });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ success: false, error: 'Please provide a valid email address.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
        }

        if (isDbConnected()) {
            const existing = await User.findOne({ email });
            if (existing) {
                return res.status(409).json({ success: false, error: 'An account already exists for this email.' });
            }
        } else {
            const existing = (getStore().users || []).find(user => user.email === email);
            if (existing) {
                return res.status(409).json({ success: false, error: 'An account already exists for this email.' });
            }
        }

        const accountTypeError = getAccountTypeError(accountType, { email, role: 'student' });
        if (accountTypeError) {
            return res.status(403).json({ success: false, error: accountTypeError });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        let user;

        if (isDbConnected()) {
            user = await User.create({
                name,
                email,
                passwordHash,
                role: 'student',
                institution: 'University Global Services',
                preferredLanguage: 'en-IN',
                languageName: 'English',
                voiceEnabled: true,
                voiceSpeed: 1.0,
                autoSpeak: true
            });
        } else {
            user = {
                _id: `usr-${Date.now()}`,
                name,
                email,
                passwordHash,
                role: 'student',
                institution: 'University Global Services',
                preferredLanguage: 'en-IN',
                languageName: 'English',
                voiceEnabled: true,
                voiceSpeed: 1.0,
                autoSpeak: true,
                createdAt: new Date()
            };
            getStore().users.unshift(user);
        }

        const token = createSessionToken(user);
        return res.status(201).json({
            success: true,
            token,
            user: sanitizeUser(user),
            message: 'Account created successfully.'
        });
    } catch (error) {
        console.error('Register error:', error);
        return res.status(500).json({ success: false, error: 'Registration failed.' });
    }
});

router.post('/login', async (req, res) => {
    try {
        await ensureDemoUser();

        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        const accountType = requestedAccountType(req.body.accountType);

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Email and password are required.' });
        }

        if (!accountType) {
            return res.status(400).json({ success: false, error: 'Select a valid account type.' });
        }

        let user;
        if (isDbConnected()) {
            user = await User.findOne({ email });
        } else {
            user = (getStore().users || []).find(item => item.email === email);
        }

        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash || '');
        if (!passwordMatches) {
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        const accountTypeError = getAccountTypeError(accountType, user);
        if (accountTypeError) {
            return res.status(403).json({ success: false, error: accountTypeError });
        }

        const token = createSessionToken(user);
        if (isDbConnected()) {
            await User.findByIdAndUpdate(user._id, { lastLogin: new Date() }, { new: true });
        }

        return res.json({
            success: true,
            token,
            user: sanitizeUser(user),
            message: 'Login successful.'
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ success: false, error: 'Login failed.' });
    }
});

router.get('/me', requireAuth, async (req, res) => {
    try {
        let user;
        if (isDbConnected()) {
            user = await User.findById(req.user.id).lean();
        } else {
            user = (getStore().users || []).find(item => item._id === req.user.id || item.email === req.user.email) || null;
        }

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found.' });
        }

        return res.json({ success: true, user: sanitizeUser(user) });
    } catch (error) {
        console.error('Get current user error:', error);
        return res.status(500).json({ success: false, error: 'Unable to fetch user profile.' });
    }
});

router.put('/profile/travel-details', requireAuth, async (req, res) => {
    try {
        const { visaType, visaValidFrom, visaValidUntil, passportType, passportValidUntil } = req.body;

        if (typeof visaType !== 'string' || visaType.trim().length > 100) {
            return res.status(400).json({ success: false, error: 'Visa type must be 100 characters or fewer.' });
        }

        if (typeof passportType !== 'string' || !passportTypes.has(passportType)) {
            return res.status(400).json({ success: false, error: 'Select a valid passport type.' });
        }

        const parsedVisaValidFrom = parseDateInput(visaValidFrom);
        const parsedVisaValidUntil = parseDateInput(visaValidUntil);
        const parsedPassportValidUntil = parseDateInput(passportValidUntil);
        if (!parsedVisaValidFrom.valid || !parsedVisaValidUntil.valid || !parsedPassportValidUntil.valid) {
            return res.status(400).json({ success: false, error: 'Enter valid dates for the travel document details.' });
        }

        if (
            parsedVisaValidFrom.date &&
            parsedVisaValidUntil.date &&
            parsedVisaValidFrom.date > parsedVisaValidUntil.date
        ) {
            return res.status(400).json({ success: false, error: 'Visa validity end date must be on or after the start date.' });
        }

        const updates = {
            visaType: visaType.trim(),
            visaValidFrom: parsedVisaValidFrom.date,
            visaValidUntil: parsedVisaValidUntil.date,
            passportType,
            passportValidUntil: parsedPassportValidUntil.date
        };

        let user;
        if (isDbConnected()) {
            user = await User.findByIdAndUpdate(req.user.id, updates, {
                new: true,
                runValidators: true
            });
        } else {
            user = (getStore().users || []).find(
                item => item._id === req.user.id || item.email === req.user.email
            ) || null;
            if (user) Object.assign(user, updates);
        }

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found.' });
        }

        return res.json({
            success: true,
            user: sanitizeUser(user),
            message: 'Travel document details saved.'
        });
    } catch (error) {
        console.error('Save travel document details error:', error);
        return res.status(500).json({ success: false, error: 'Unable to save travel document details.' });
    }
});

router.post('/logout', (req, res) => {
    return res.json({ success: true, message: 'Logged out successfully.' });
});

module.exports = router;
