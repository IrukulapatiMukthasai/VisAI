const express = require('express');
const router = express.Router();
const { isDbConnected, getStore } = require('../config/db');
const Conversation = require('../models/Conversation');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// GET /api/conversations
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    if (isDbConnected()) {
      const convs = await Conversation.find({ userId }).sort({ updatedAt: -1 }).limit(20);
      return res.json({ success: true, count: convs.length, conversations: convs });
    } else {
      const convs = (getStore().conversations || []).filter(c => c.userId === userId || c.userId === req.user.email || c.userId === 'student-demo');
      return res.json({ success: true, count: convs.length, conversations: convs });
    }
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch conversations' });
  }
});

// GET /api/conversations/:sessionId
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;
    if (isDbConnected()) {
      const conv = await Conversation.findOne({ sessionId, userId });
      if (!conv) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
      return res.json({ success: true, conversation: conv });
    } else {
      const conv = (getStore().conversations || []).find(c => c.sessionId === sessionId);
      if (!conv) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
      return res.json({ success: true, conversation: conv });
    }
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve conversation' });
  }
});

// POST /api/conversations/new
router.post('/new', async (req, res) => {
  try {
    const { title, language, country, visaType } = req.body;
    const sessionId = 'sess-' + Date.now();
    const newConv = {
      _id: 'conv-' + Date.now(),
      userId: req.user.id,
      sessionId,
      title: title || 'New Consultation',
      preferredLanguage: language || 'en-IN',
      country: country || 'US',
      visaType: visaType || 'all',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    if (isDbConnected()) {
      await Conversation.create(newConv);
    } else {
      getStore().conversations.unshift(newConv);
    }

    return res.status(201).json({
      success: true,
      sessionId,
      conversation: newConv
    });
  } catch (error) {
    console.error('Error creating new conversation:', error);
    return res.status(500).json({ success: false, error: 'Failed to create conversation' });
  }
});

// PATCH /api/conversations/:sessionId/rename
router.patch('/:sessionId/rename', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { title } = req.body;
    const userId = req.user.id;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Valid title string is required.' });
    }

    const cleanTitle = title.trim();

    if (isDbConnected()) {
      const updated = await Conversation.findOneAndUpdate(
        { sessionId, userId },
        { title: cleanTitle, updatedAt: new Date() },
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
      return res.json({ success: true, conversation: updated });
    } else {
      const conv = (getStore().conversations || []).find(c => c.sessionId === sessionId);
      if (!conv) {
        return res.status(404).json({ success: false, error: 'Conversation not found' });
      }
      conv.title = cleanTitle;
      conv.updatedAt = new Date();
      return res.json({ success: true, conversation: conv });
    }
  } catch (error) {
    console.error('Error renaming conversation:', error);
    return res.status(500).json({ success: false, error: 'Failed to rename conversation' });
  }
});

// DELETE /api/conversations/:sessionId
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;
    if (isDbConnected()) {
      await Conversation.deleteOne({ sessionId, userId });
    } else {
      const store = getStore();
      store.conversations = (store.conversations || []).filter(c => !(c.sessionId === sessionId && (c.userId === userId || c.userId === 'student-demo')));
    }
    return res.json({ success: true, message: 'Conversation cleared.' });
  } catch (error) {
    console.error('Error clearing conversation:', error);
    return res.status(500).json({ success: false, error: 'Failed to clear conversation' });
  }
});

module.exports = router;

