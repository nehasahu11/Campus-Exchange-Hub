const { pool } = require('../config/db');

/**
 * Insert a new notification for a user.
 * @param {Object} params
 * @param {number} params.userId
 * @param {string} params.type    — message | review | reservation | wishlist | system
 * @param {string} params.title
 * @param {string} params.message
 * @param {string} [params.link]
 * @returns {number} insertId
 */
const createNotification = async ({ userId, type, title, message, link = null }) => {
  const [result] = await pool.query(
    `INSERT INTO notifications (user_id, type, title, message, link)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, type, title, message, link]
  );
  return result.insertId;
};

/**
 * Get all notifications for a user, newest first.
 * Optionally filter to unread only.
 */
const findByUser = async (userId, unreadOnly = false) => {
  const where = unreadOnly
    ? 'WHERE n.user_id = ? AND n.is_read = 0'
    : 'WHERE n.user_id = ?';

  const [rows] = await pool.query(
    `SELECT id, type, title, message, link, is_read, created_at
     FROM notifications n
     ${where}
     ORDER BY created_at DESC
     LIMIT 100`,
    [userId]
  );
  return rows;
};

/**
 * Count unread notifications for a user.
 * Used for the navbar badge.
 */
const countUnread = async (userId) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM notifications
     WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return rows[0]?.count || 0;
};

/**
 * Mark a single notification as read.
 */
const markRead = async (notificationId, userId) => {
  const [result] = await pool.query(
    `UPDATE notifications SET is_read = 1
     WHERE id = ? AND user_id = ?`,
    [notificationId, userId]
  );
  return result.affectedRows > 0;
};

/**
 * Mark all notifications as read for a user.
 */
const markAllRead = async (userId) => {
  const [result] = await pool.query(
    `UPDATE notifications SET is_read = 1
     WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return result.affectedRows;
};

/**
 * Delete all notifications older than 30 days for a user.
 */
const deleteOld = async (userId) => {
  const [result] = await pool.query(
    `DELETE FROM notifications
     WHERE user_id = ?
       AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)`,
    [userId]
  );
  return result.affectedRows;
};

module.exports = {
  createNotification,
  findByUser,
  countUnread,
  markRead,
  markAllRead,
  deleteOld,
};