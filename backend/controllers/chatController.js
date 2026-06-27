const chatModel         = require('../models/chatModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { successResponse } = require('../utils/helpers');

/* ─────────────────────────────────────────────────────────
   Helper — fire a notification silently
───────────────────────────────────────────────────────── */
const notify = async (userId, type, title, message, link = null) => {
  try {
    await notificationModel.createNotification({ userId, type, title, message, link });
  } catch (err) {
    console.error('Chat notification failed:', err.message);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/chat/conversations
   Protected — all conversations for the logged-in user
───────────────────────────────────────────────────────── */
const getConversations = async (req, res, next) => {
  try {
    const conversations = await chatModel.getConversationsByUser(req.user.id);
    const totalUnread   = await chatModel.countTotalUnread(req.user.id);

    return res.status(200).json(
      successResponse('Conversations fetched.', { conversations, totalUnread })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/chat/conversations/:id
   Protected — single conversation detail + messages
───────────────────────────────────────────────────────── */
const getConversation = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or you are not a participant.',
      });
    }

    const messages = await chatModel.getMessages(parseInt(id), req.user.id, 100);

    // Mark received messages as read
    await chatModel.markMessagesRead(parseInt(id), req.user.id);

    return res.status(200).json(
      successResponse('Conversation fetched.', { conversation, messages })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/chat/send
   Protected — send a message (finds or creates conversation)

   Body:
     recipient_id  {number}  — the user to send to
     content       {string}  — message text
     product_id    {number}  — optional, links chat to a listing
───────────────────────────────────────────────────────── */
const sendMessage = async (req, res, next) => {
  try {
    const { recipient_id, content, product_id } = req.body;

    if (!recipient_id || isNaN(parseInt(recipient_id))) {
      return res.status(400).json({ success: false, message: 'recipient_id is required.' });
    }

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty.' });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Message must be under 2000 characters.',
      });
    }

    const recipientId = parseInt(recipient_id);

    if (recipientId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot send a message to yourself.',
      });
    }

    // Verify recipient exists
    const [recipientRows] = await pool.query(
      `SELECT id, name FROM users WHERE id = ? AND is_active = 1 LIMIT 1`,
      [recipientId]
    );
    if (recipientRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Recipient not found.' });
    }

    const parsedProductId = product_id ? parseInt(product_id) : null;

    // Find or create conversation
    const { conversationId, isNew } = await chatModel.findOrCreateConversation(
      req.user.id,
      recipientId,
      parsedProductId
    );

    // Insert message
    const messageId = await chatModel.sendMessage(
      conversationId,
      req.user.id,
      content.trim()
    );

    // Fetch the inserted message with sender details
    const [msgRows] = await pool.query(
      `SELECT m.id, m.conversation_id, m.sender_id, m.content,
              m.is_read, m.created_at,
              u.name AS sender_name, u.avatar_url AS sender_avatar
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = ?
       LIMIT 1`,
      [messageId]
    );

    const message = msgRows[0];

    // Notify the recipient (in-app only — email for offline is handled separately)
    let productTitle = null;
    if (parsedProductId) {
      const [pRows] = await pool.query(
        `SELECT title FROM products WHERE id = ? LIMIT 1`,
        [parsedProductId]
      );
      productTitle = pRows[0]?.title || null;
    }

    await notify(
      recipientId,
      'message',
      `New message from ${req.user.name}`,
      productTitle
        ? `About "${productTitle}": ${content.trim().substring(0, 80)}${content.length > 80 ? '…' : ''}`
        : `${content.trim().substring(0, 100)}${content.length > 100 ? '…' : ''}`,
      `/pages/chat.html`
    );

    return res.status(201).json(
      successResponse('Message sent.', {
        message,
        conversation_id: conversationId,
        is_new_conversation: isNew,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/chat/conversations/:id/poll
   Protected — returns new messages since a given message ID
   Used by the frontend polling loop

   Query params:
     after_id  {number}  — last known message ID (default 0)
───────────────────────────────────────────────────────── */
const pollMessages = async (req, res, next) => {
  try {
    const { id }      = req.params;
    const { after_id } = req.query;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    // Verify user is a participant
    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    const afterId  = parseInt(after_id) || 0;
    const messages = await chatModel.getNewMessages(parseInt(id), afterId);

    // Mark any newly received messages as read
    if (messages.length > 0) {
      await chatModel.markMessagesRead(parseInt(id), req.user.id);
    }

    return res.status(200).json(
      successResponse('Poll complete.', { messages })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/chat/conversations/:id/messages
   Protected — paginated older messages (load more)

   Query params:
     before_id  {number}  — load messages before this ID
     limit      {number}  — default 50
───────────────────────────────────────────────────────── */
const getOlderMessages = async (req, res, next) => {
  try {
    const { id }              = req.params;
    const { before_id, limit } = req.query;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    const perPage  = Math.min(50, Math.max(1, parseInt(limit) || 50));
    const messages = await chatModel.getMessages(
      parseInt(id),
      req.user.id,
      perPage,
      before_id ? parseInt(before_id) : null
    );

    return res.status(200).json(
      successResponse('Older messages fetched.', { messages })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/chat/conversations/:id/read
   Protected — mark all messages in a conversation as read
───────────────────────────────────────────────────────── */
const markConversationRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    const marked = await chatModel.markMessagesRead(parseInt(id), req.user.id);

    return res.status(200).json(
      successResponse(`${marked} message${marked !== 1 ? 's' : ''} marked as read.`, { marked })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/chat/unread
   Protected — total unread message count for navbar badge
───────────────────────────────────────────────────────── */
const getUnreadCount = async (req, res, next) => {
  try {
    const count = await chatModel.countTotalUnread(req.user.id);
    return res.status(200).json(
      successResponse('Unread count fetched.', { count })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/chat/start
   Protected — open or create a conversation with a user about a product
   Used by the "Message Seller" button on product-detail.html

   Body:
     recipient_id  {number}
     product_id    {number}  — optional
───────────────────────────────────────────────────────── */
const startConversation = async (req, res, next) => {
  try {
    const { recipient_id, product_id } = req.body;

    if (!recipient_id || isNaN(parseInt(recipient_id))) {
      return res.status(400).json({ success: false, message: 'recipient_id is required.' });
    }

    const recipientId     = parseInt(recipient_id);
    const parsedProductId = product_id ? parseInt(product_id) : null;

    if (recipientId === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot chat with yourself.' });
    }

    const [recipientRows] = await pool.query(
      `SELECT id FROM users WHERE id = ? AND is_active = 1 LIMIT 1`,
      [recipientId]
    );
    if (recipientRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const { conversationId, isNew } = await chatModel.findOrCreateConversation(
      req.user.id,
      recipientId,
      parsedProductId
    );

    const conversation = await chatModel.getConversationById(conversationId, req.user.id);

    return res.status(200).json(
      successResponse('Conversation ready.', {
        conversation,
        conversation_id:     conversationId,
        is_new_conversation: isNew,
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getConversation,
  sendMessage,
  pollMessages,
  getOlderMessages,
  markConversationRead,
  getUnreadCount,
  startConversation,
};