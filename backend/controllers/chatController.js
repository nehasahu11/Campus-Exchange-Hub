const chatModel         = require('../models/chatModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { successResponse } = require('../utils/helpers');

const notify = async (userId, type, title, message, link = null) => {
  try { await notificationModel.createNotification({ userId, type, title, message, link }); } catch {}
};

const getConversations = async (req, res, next) => {
  try {
    const conversations = await chatModel.getConversationsByUser(req.user.id);
    const totalUnread   = await chatModel.countTotalUnread(req.user.id);
    return res.status(200).json(successResponse('Conversations.', { conversations, totalUnread }));
  } catch (error) { next(error); }
};

const getConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: 'Not found.' });

    const messages = await chatModel.getMessages(parseInt(id), 100);
    await chatModel.markMessagesRead(parseInt(id), req.user.id);

    return res.status(200).json(successResponse('Conversation.', { conversation, messages }));
  } catch (error) { next(error); }
};

const sendMessage = async (req, res, next) => {
  try {
    const { recipient_id, content, product_id } = req.body;
    if (!recipient_id || isNaN(parseInt(recipient_id))) return res.status(400).json({ success: false, message: 'recipient_id required.' });
    if (!content || content.trim().length === 0) return res.status(400).json({ success: false, message: 'Content cannot be empty.' });
    if (content.trim().length > 2000) return res.status(400).json({ success: false, message: 'Message too long.' });

    const recipientId = parseInt(recipient_id);
    if (recipientId === req.user.id) return res.status(400).json({ success: false, message: 'Cannot message yourself.' });

    const [rRows] = await pool.query(`SELECT id, name FROM users WHERE id=? AND is_active=1 LIMIT 1`, [recipientId]);
    if (rRows.length === 0) return res.status(404).json({ success: false, message: 'Recipient not found.' });

    const parsedProductId = product_id ? parseInt(product_id) : null;
    const { conversationId, isNew } = await chatModel.findOrCreateConversation(req.user.id, recipientId, parsedProductId);

    const safeContent = content.trim().replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const messageId   = await chatModel.sendMessage(conversationId, req.user.id, safeContent);

    const [msgRows] = await pool.query(`
      SELECT m.id, m.conversation_id, m.sender_id, m.content, m.is_read, m.created_at,
             u.name AS sender_name, u.avatar_url AS sender_avatar
      FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.id=? LIMIT 1
    `, [messageId]);

    await notify(recipientId, 'message', `New message from ${req.user.name}`,
      safeContent.substring(0, 100) + (safeContent.length > 100 ? '…' : ''), '/pages/chat.html');

    return res.status(201).json(successResponse('Message sent.', {
      message: msgRows[0], conversation_id: conversationId, is_new_conversation: isNew,
    }));
  } catch (error) { next(error); }
};

const pollMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { after_id } = req.query;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: 'Not found.' });

    const afterId  = parseInt(after_id) || 0;
    const messages = await chatModel.getNewMessages(parseInt(id), afterId);
    if (messages.length > 0) await chatModel.markMessagesRead(parseInt(id), req.user.id);

    return res.status(200).json(successResponse('Poll.', { messages }));
  } catch (error) { next(error); }
};

const getOlderMessages = async (req, res, next) => {
  try {
    const { id }              = req.params;
    const { before_id, limit } = req.query;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: 'Not found.' });

    const perPage  = Math.min(50, Math.max(1, parseInt(limit) || 50));
    const messages = await chatModel.getMessages(parseInt(id), perPage, before_id ? parseInt(before_id) : null);
    return res.status(200).json(successResponse('Older messages.', { messages }));
  } catch (error) { next(error); }
};

const markConversationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    const conversation = await chatModel.getConversationById(parseInt(id), req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: 'Not found.' });
    await chatModel.markMessagesRead(parseInt(id), req.user.id);
    return res.status(200).json(successResponse('Marked read.', {}));
  } catch (error) { next(error); }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const count = await chatModel.countTotalUnread(req.user.id);
    return res.status(200).json(successResponse('Unread count.', { count }));
  } catch (error) { next(error); }
};

const startConversation = async (req, res, next) => {
  try {
    const { recipient_id, product_id } = req.body;
    if (!recipient_id || isNaN(parseInt(recipient_id))) return res.status(400).json({ success: false, message: 'recipient_id required.' });

    const recipientId     = parseInt(recipient_id);
    const parsedProductId = product_id ? parseInt(product_id) : null;
    if (recipientId === req.user.id) return res.status(400).json({ success: false, message: 'Cannot chat with yourself.' });

    const [rRows] = await pool.query(`SELECT id FROM users WHERE id=? AND is_active=1 LIMIT 1`, [recipientId]);
    if (rRows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });

    const { conversationId, isNew } = await chatModel.findOrCreateConversation(req.user.id, recipientId, parsedProductId);
    const conversation = await chatModel.getConversationById(conversationId, req.user.id);

    return res.status(200).json(successResponse('Conversation ready.', {
      conversation, conversation_id: conversationId, is_new_conversation: isNew,
    }));
  } catch (error) { next(error); }
};

module.exports = {
  getConversations, getConversation, sendMessage, pollMessages,
  getOlderMessages, markConversationRead, getUnreadCount, startConversation,
};