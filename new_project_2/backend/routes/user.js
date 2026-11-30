const express = require('express');
const router = express.Router();
const { isDbConnected, getStore } = require('../config/db');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

const LANGUAGE_MAP = {
  'en-IN': 'English',
  'te-IN': 'Telugu',
  'hi-IN': 'Hindi',
  'ta-IN': 'Tamil',
  'kn-IN': 'Kannada',
  'ml-IN': 'Malayalam'
};

// GET /api/user/preferences
router.get('/preferences', async (req, res) => {
  try {
    if (isDbConnected()) {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found.' });
      }
      return res.json({
        success: true,
        preferences: {
          preferredLanguage: user.preferredLanguage || 'en-IN',
          languageName: user.languageName || 'English',
          voiceEnabled: user.voiceEnabled ?? true,
          voiceSpeed: user.voiceSpeed || 1.0,
          autoSpeak: user.autoSpeak ?? true
        }
      });
    } else {
      const user = getStore().users[0];
      return res.json({
        success: true,
        preferences: {
          preferredLanguage: user.preferredLanguage || 'en-IN',
          languageName: user.languageName || 'English',
          voiceEnabled: user.voiceEnabled ?? true,
          voiceSpeed: user.voiceSpeed || 1.0,
          autoSpeak: user.autoSpeak ?? true
        }
      });
    }
  } catch (error) {
    console.error('Error fetching preferences:', error);
    return res.status(500).json({ success: false, error: 'Failed to get user preferences' });
  }
});

// PUT /api/user/language
router.put('/language', async (req, res) => {
  try {
    const { language } = req.body;
    if (!language || !LANGUAGE_MAP[language]) {
      return res.status(400).json({ success: false, error: 'Valid language code required (e.g. en-IN, te-IN, hi-IN, ta-IN, kn-IN, ml-IN).' });
    }

    const languageName = LANGUAGE_MAP[language];

    if (isDbConnected()) {
      await User.findByIdAndUpdate(
        req.user.id,
        { preferredLanguage: language, languageName },
        { new: true }
      );
    } else {
      const user = getStore().users.find(item => item._id === req.user.id || item.email === req.user.email) || getStore().users[0];
      user.preferredLanguage = language;
      user.languageName = languageName;
    }

    return res.json({
      success: true,
      preferredLanguage: language,
      languageName,
      message: `Preferred language updated to ${languageName}.`
    });
  } catch (error) {
    console.error('Error updating language:', error);
    return res.status(500).json({ success: false, error: 'Failed to update language' });
  }
});

// PUT /api/user/voice
router.put('/voice', async (req, res) => {
  try {
    const { voiceEnabled, voiceSpeed, autoSpeak } = req.body;

    const updates = {};
    if (typeof voiceEnabled === 'boolean') updates.voiceEnabled = voiceEnabled;
    if (typeof voiceSpeed === 'number') updates.voiceSpeed = voiceSpeed;
    if (typeof autoSpeak === 'boolean') updates.autoSpeak = autoSpeak;

    if (isDbConnected()) {
      await User.findByIdAndUpdate(req.user.id, updates, { new: true });
    } else {
      const user = getStore().users.find(item => item._id === req.user.id || item.email === req.user.email) || getStore().users[0];
      Object.assign(user, updates);
    }

    return res.json({
      success: true,
      updates,
      message: 'Voice preferences updated successfully.'
    });
  } catch (error) {
    console.error('Error updating voice preferences:', error);
    return res.status(500).json({ success: false, error: 'Failed to update voice preferences' });
  }
});

module.exports = router;

