const express    = require('express');
const router     = express.Router();
const chatCtrl   = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

// All chat routes require authentication

// ── Conversations ──────────────────────────────────────────

// GET  /api/chat/conversations         — list all conversations
router.get('/conversations',
  protect, chatCtrl.getConversations);

// POST /api/chat/start                 — open / find a conversation
router.post('/start',
  protect, chatCtrl.startConversation);

// GET  /api/chat/conversations/:id     — single conversation + messages
router.get('/conversations/:id',
  protect, chatCtrl.getConversation);

// PATCH /api/chat/conversations/:id/read — mark all messages read
router.patch('/conversations/:id/read',
  protect, chatCtrl.markConversationRead);

// ── Messages ───────────────────────────────────────────────

// POST /api/chat/send                        — send a message
router.post('/send',
  protect, chatCtrl.sendMessage);

// GET  /api/chat/conversations/:id/poll      — poll for new messages
router.get('/conversations/:id/poll',
  protect, chatCtrl.pollMessages);

// GET  /api/chat/conversations/:id/messages  — load older messages
router.get('/conversations/:id/messages',
  protect, chatCtrl.getOlderMessages);

// ── Unread badge ───────────────────────────────────────────

// GET  /api/chat/unread                — total unread count
router.get('/unread',
  protect, chatCtrl.getUnreadCount);

module.exports = router;