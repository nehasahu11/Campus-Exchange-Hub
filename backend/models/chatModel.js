const { pool } = require('../config/db');

/* ─────────────────────────────────────────────────────────
   CONVERSATIONS
───────────────────────────────────────────────────────── */

/**
 * Find an existing conversation between two users about a product.
 * participant order is normalised (lower id first) to avoid duplicates.
 *
 * @returns {Object|null}
 */
const findConversation = async (userOneId, userTwoId, productId = null) => {
  const p1 = Math.min(userOneId, userTwoId);
  const p2 = Math.max(userOneId, userTwoId);

  let sql    = `SELECT * FROM conversations WHERE participant_one = ? AND participant_two = ?`;
  const args = [p1, p2];

  if (productId !== null) {
    sql += ` AND product_id = ?`;
    args.push(productId);
  } else {
    sql += ` AND product_id IS NULL`;
  }

  sql += ` LIMIT 1`;

  const [rows] = await pool.query(sql, args);
  return rows[0] || null;
};

/**
 * Create a new conversation thread.
 * Normalises participant order so (A,B) and (B,A) map to the same row.
 *
 * @returns {number} insertId
 */
const createConversation = async (userOneId, userTwoId, productId = null) => {
  const p1 = Math.min(userOneId, userTwoId);
  const p2 = Math.max(userOneId, userTwoId);

  const [result] = await pool.query(
    `INSERT INTO conversations (participant_one, participant_two, product_id)
     VALUES (?, ?, ?)`,
    [p1, p2, productId || null]
  );
  return result.insertId;
};

/**
 * Find or create a conversation — the single entry point
 * used by the send-message controller.
 *
 * @returns {{ conversationId: number, isNew: boolean }}
 */
const findOrCreateConversation = async (userOneId, userTwoId, productId = null) => {
  const existing = await findConversation(userOneId, userTwoId, productId);
  if (existing) return { conversationId: existing.id, isNew: false };

  const id = await createConversation(userOneId, userTwoId, productId);
  return { conversationId: id, isNew: true };
};

/**
 * Get all conversations for a user, with the most recently active first.
 * Returns one row per conversation with:
 *   - the other participant's name + avatar
 *   - the related product title + image (if any)
 *   - the last message preview
 *   - count of unread messages sent TO this user
 */
const getConversationsByUser = async (userId) => {
  const [rows] = await pool.query(
    `SELECT
       c.id                AS conversation_id,
       c.product_id,
       c.last_message_at,
       c.created_at,

       /* Other participant */
       CASE WHEN c.participant_one = ? THEN c.participant_two
            ELSE c.participant_one END AS other_user_id,

       ou.name         AS other_user_name,
       ou.avatar_url   AS other_user_avatar,
       ou.college      AS other_user_college,

       /* Product context */
       p.title         AS product_title,
       p.price         AS product_price,
       p.listing_type  AS product_listing_type,
       pi.image_url    AS product_image,

       /* Last message */
       lm.content      AS last_message,
       lm.sender_id    AS last_sender_id,
       lm.created_at   AS last_message_time,

       /* Unread count for this user */
       (SELECT COUNT(*) FROM messages m
        WHERE m.conversation_id = c.id
          AND m.sender_id      != ?
          AND m.is_read         = 0)  AS unread_count

     FROM conversations c

     /* Join other participant */
     JOIN users ou ON ou.id = (
       CASE WHEN c.participant_one = ? THEN c.participant_two
            ELSE c.participant_one END
     )

     /* Left join product context */
     LEFT JOIN products       p  ON p.id          = c.product_id
     LEFT JOIN product_images pi ON pi.product_id = c.product_id AND pi.is_primary = 1

     /* Subquery for last message */
     LEFT JOIN messages lm ON lm.id = (
       SELECT id FROM messages
       WHERE conversation_id = c.id
       ORDER BY created_at DESC
       LIMIT 1
     )

     WHERE c.participant_one = ? OR c.participant_two = ?

     ORDER BY c.last_message_at DESC`,
    [userId, userId, userId, userId, userId]
  );
  return rows;
};

/**
 * Get a single conversation by ID, verified to include this user.
 */
const getConversationById = async (conversationId, userId) => {
  const [rows] = await pool.query(
    `SELECT c.*,
       ou.id AS other_user_id, ou.name AS other_user_name,
       ou.avatar_url AS other_user_avatar, ou.college AS other_user_college,
       p.title AS product_title, p.price AS product_price,
       p.listing_type AS product_listing_type, p.is_available AS product_is_available,
       p.seller_id AS product_seller_id,
       pi.image_url AS product_image
     FROM conversations c
     JOIN users ou ON ou.id = (
       CASE WHEN c.participant_one = ? THEN c.participant_two
            ELSE c.participant_one END
     )
     LEFT JOIN products       p  ON p.id          = c.product_id
     LEFT JOIN product_images pi ON pi.product_id = c.product_id AND pi.is_primary = 1
     WHERE c.id = ?
       AND (c.participant_one = ? OR c.participant_two = ?)
     LIMIT 1`,
    [userId, conversationId, userId, userId]
  );
  return rows[0] || null;
};

/**
 * Update last_message_at timestamp on a conversation.
 * Called every time a message is inserted.
 */
const touchConversation = async (conversationId) => {
  await pool.query(
    `UPDATE conversations SET last_message_at = NOW() WHERE id = ?`,
    [conversationId]
  );
};

/* ─────────────────────────────────────────────────────────
   MESSAGES
───────────────────────────────────────────────────────── */

/**
 * Insert a new message into a conversation.
 * @returns {number} insertId
 */
const sendMessage = async (conversationId, senderId, content) => {
  const [result] = await pool.query(
    `INSERT INTO messages (conversation_id, sender_id, content)
     VALUES (?, ?, ?)`,
    [conversationId, senderId, content.trim()]
  );
  await touchConversation(conversationId);
  return result.insertId;
};

/**
 * Fetch all messages in a conversation, oldest first.
 * Includes sender name + avatar for bubble rendering.
 *
 * @param {number} conversationId
 * @param {number} userId         — used to determine sent vs received
 * @param {number} limit          — max messages to return (default 100)
 * @param {number} beforeId       — for older-message pagination (optional)
 * @returns {Array}
 */
const getMessages = async (conversationId, userId, limit = 100, beforeId = null) => {
  let sql = `
    SELECT
      m.id, m.conversation_id, m.sender_id, m.content,
      m.is_read, m.created_at,
      u.name AS sender_name, u.avatar_url AS sender_avatar
    FROM messages m
    JOIN users u ON u.id = m.sender_id
    WHERE m.conversation_id = ?
  `;
  const args = [conversationId];

  if (beforeId) {
    sql += ` AND m.id < ?`;
    args.push(beforeId);
  }

  sql += ` ORDER BY m.created_at DESC LIMIT ?`;
  args.push(limit);

  const [rows] = await pool.query(sql, args);
  // Reverse so oldest is first for display
  return rows.reverse();
};

/**
 * Fetch messages received in a conversation after a given message ID.
 * Used for polling — returns only new messages since last poll.
 *
 * @param {number} conversationId
 * @param {number} afterId        — last known message ID
 * @returns {Array}
 */
const getNewMessages = async (conversationId, afterId) => {
  const [rows] = await pool.query(
    `SELECT
       m.id, m.conversation_id, m.sender_id, m.content,
       m.is_read, m.created_at,
       u.name AS sender_name, u.avatar_url AS sender_avatar
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = ? AND m.id > ?
     ORDER BY m.created_at ASC`,
    [conversationId, afterId]
  );
  return rows;
};

/**
 * Mark all messages in a conversation as read for the given recipient.
 * Only marks messages sent by the OTHER user, not the reader's own.
 */
const markMessagesRead = async (conversationId, readerId) => {
  const [result] = await pool.query(
    `UPDATE messages
     SET is_read = 1
     WHERE conversation_id = ?
       AND sender_id       != ?
       AND is_read          = 0`,
    [conversationId, readerId]
  );
  return result.affectedRows;
};

/**
 * Count total unread messages across ALL conversations for a user.
 * Used for the navbar badge.
 */
const countTotalUnread = async (userId) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM messages m
     JOIN conversations c ON c.id = m.conversation_id
     WHERE (c.participant_one = ? OR c.participant_two = ?)
       AND m.sender_id != ?
       AND m.is_read   =  0`,
    [userId, userId, userId]
  );
  return rows[0]?.count || 0;
};

/**
 * Get the most recent message ID in a conversation.
 * Used as the baseline for polling.
 */
const getLatestMessageId = async (conversationId) => {
  const [rows] = await pool.query(
    `SELECT id FROM messages
     WHERE conversation_id = ?
     ORDER BY id DESC LIMIT 1`,
    [conversationId]
  );
  return rows[0]?.id || 0;
};

module.exports = {
  findConversation,
  createConversation,
  findOrCreateConversation,
  getConversationsByUser,
  getConversationById,
  touchConversation,
  sendMessage,
  getMessages,
  getNewMessages,
  markMessagesRead,
  countTotalUnread,
  getLatestMessageId,
};