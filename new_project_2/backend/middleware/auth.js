const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isDbConnected, getStore } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'visai-local-dev-secret';

const getEffectiveRole = (user) => {
    const adminEmails = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map(email => email.trim().toLowerCase())
        .filter(Boolean);

    if (adminEmails.includes(String(user.email || '').trim().toLowerCase())) {
        return 'compliance_admin';
    }

    return user.role;
};

const getTokenFromRequest = (req) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }

    if (req.cookies && req.cookies.visai_token) {
        return req.cookies.visai_token;
    }

    return null;
};

const findUser = async (payload) => {
    if (isDbConnected()) {
        return User.findById(payload.id).lean();
    }

    return (getStore().users || []).find(
        user => user._id === payload.id || user.email === payload.email
    ) || null;
};

const requireAuth = async (req, res, next) => {
    try {
        const token = getTokenFromRequest(req);
        if (!token) {
            return res.status(401).json({ success: false, error: 'Authentication required.' });
        }

        const payload = jwt.verify(token, JWT_SECRET);
        const user = await findUser(payload);

        if (!user) {
            return res.status(401).json({ success: false, error: 'User session expired.' });
        }

        req.user = {
            id: user._id.toString(),
            _id: user._id,
            name: user.name,
            email: user.email,
            role: getEffectiveRole(user),
            preferredLanguage: user.preferredLanguage,
            languageName: user.languageName,
            voiceEnabled: user.voiceEnabled,
            voiceSpeed: user.voiceSpeed,
            autoSpeak: user.autoSpeak
        };

        next();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Invalid or expired session.' });
    }
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'compliance_admin') {
        return res.status(403).json({ success: false, error: 'Administrator access required.' });
    }

    return next();
};

const optionalAuth = async (req, res, next) => {
    try {
        const token = getTokenFromRequest(req);
        if (!token) {
            req.user = null;
            return next();
        }

        const payload = jwt.verify(token, JWT_SECRET);
        const user = await findUser(payload);
        req.user = user ? { ...user, id: user._id.toString(), _id: user._id } : null;
        next();
    } catch (error) {
        req.user = null;
        next();
    }
};

module.exports = {
    requireAuth,
    requireAdmin,
    optionalAuth,
    getEffectiveRole,
    JWT_SECRET
};
