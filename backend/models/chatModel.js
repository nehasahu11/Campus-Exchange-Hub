const { pool } = require('../config/db');

const findOrCreateConversation = async (userOneId, userTwoId, productId = null) => {
  const p1 = Math.min(userOneId, userTwoId);
  const p2 = Math.max(userOneId, userTwoId);

  let sql    = `SELECT id FROM conversations WHERE participant_one=? AND participant_two=?`;
  const args = [p1, p2];

  if (productId !== null) {
    sql += ` AND product_id=?`;
    args.push(productId);
  } else {
    sql += ` AND product_id IS NULL`;
  }

  sql += ' LIMIT 1';
  const [existing] = await pool.query(sql, args);

  if (existing.length > 0) {
    return { conversationId: existing[0].id, isNew: false };
  }

  const [result] = await pool.query(
    `INSERT INTO conversations (participant_one, participant_two, product_id) VALUES (?,?,?)`,
    [p1, p2, productId || null]
  );
  return { conversationId: result.insertId, isNew: true };
};

const getConversationsByUser = async (userId) => {
  const [rows] = await pool.query(`
    SELECT c.id AS conversation_id, c.product_id, c.last_message_at,
           CASE WHEN c.participant_one=? THEN c.participant_two ELSE c.participant_one END AS other_user_id,
           ou.name AS other_user_name, ou.avatar_url AS other_user_avatar, ou.college AS other_user_college,
           p.title AS product_title, p.price AS product_price, p.listing_type AS product_listing_type,
           pi.image_url AS product_image,
           lm.content AS last_message, lm.sender_id AS last_sender_id, lm.created_at AS last_message_time,
           (SELECT COUNT(*) FROM messages m WHERE m.conversation_id=c.id AND m.sender_id!=? AND m.is_read=0) AS unread_count
    FROM conversations c
    JOIN users ou ON ou.id=(CASE WHEN c.participant_one=? THEN c.participant_two ELSE c.participant_one END)
    LEFT JOIN products p       ON p.id=c.product_id
    LEFT JOIN product_images pi ON pi.product_id=c.product_id AND pi.is_primary=1
    LEFT JOIN messages lm ON lm.id=(SELECT id FROM messages WHERE conversation_id=c.id ORDER BY created_at DESC LIMIT 1)
    WHERE c.participant_one=? OR c.participant_two=?
    ORDER BY c.last_message_at DESC
  `, [userId, userId, userId, userId, userId]);
  return rows;
};

const getConversationById = async (conversationId, userId) => {
  const [rows] = await pool.query(`
    SELECT c.*,
           ou.id AS other_user_id, ou.name AS other_user_name,
           ou.avatar_url AS other_user_avatar, ou.college AS other_user_college,
           p.title AS product_title, p.price AS product_price,
           p.listing_type AS product_listing_type, p.seller_id AS product_seller_id,
           pi.image_url AS product_image
    FROM conversations c
    JOIN users ou ON ou.id=(CASE WHEN c.participant_one=? THEN c.participant_two ELSE c.participant_one END)
    LEFT JOIN products p       ON p.id=c.product_id
    LEFT JOIN product_images pi ON pi.product_id=c.product_id AND pi.is_primary=1
    WHERE c.id=? AND (c.participant_one=? OR c.participant_two=?) LIMIT 1
  `, [userId, conversationId, userId, userId]);
  return rows[0] || null;
};

const sendMessage = async (conversationId, senderId, content) => {
  const [result] = await pool.query(
    `INSERT INTO messages (conversation_id, sender_id, content) VALUES (?,?,?)`,
    [conversationId, senderId, content.trim()]
  );
  await pool.query(
    `UPDATE conversations SET last_message_at=NOW() WHERE id=?`,
    [conversationId]
  );
  return result.insertId;
};

const getMessages = async (conversationId, limit = 100, beforeId = null) => {
  let sql    = `SELECT m.id, m.conversation_id, m.sender_id, m.content, m.is_read, m.created_at,
                       u.name AS sender_name, u.avatar_url AS sender_avatar
                FROM messages m JOIN users u ON u.id=m.sender_id
                WHERE m.conversation_id=?`;
  const args = [conversationId];
  if (beforeId) { sql += ` AND m.id<?`; args.push(beforeId); }
  sql += ` ORDER BY m.created_at DESC LIMIT ?`;
  args.push(limit);
  const [rows] = await pool.query(sql, args);
  return rows.reverse();
};

const getNewMessages = async (conversationId, afterId) => {
  const [rows] = await pool.query(`
    SELECT m.id, m.conversation_id, m.sender_id, m.content, m.is_read, m.created_at,
           u.name AS sender_name, u.avatar_url AS sender_avatar
    FROM messages m JOIN users u ON u.id=m.sender_id
    WHERE m.conversation_id=? AND m.id>?
    ORDER BY m.created_at ASC
  `, [conversationId, afterId]);
  return rows;
};

const markMessagesRead = async (conversationId, readerId) => {
  await pool.query(
    `UPDATE messages SET is_read=1 WHERE conversation_id=? AND sender_id!=? AND is_read=0`,
    [conversationId, readerId]
  );
};

const countTotalUnread = async (userId) => {
  const [rows] = await pool.query(`
    SELECT COUNT(*) AS count FROM messages m
    JOIN conversations c ON c.id=m.conversation_id
    WHERE (c.participant_one=? OR c.participant_two=?) AND m.sender_id!=? AND m.is_read=0
  `, [userId, userId, userId]);
  return rows[0]?.count || 0;
};

module.exports = {
  findOrCreateConversation, getConversationsByUser, getConversationById,
  sendMessage, getMessages, getNewMessages, markMessagesRead, countTotalUnread,
};