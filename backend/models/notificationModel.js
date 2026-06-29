const { pool } = require('../config/db');

const createNotification = async ({ userId, type, title, message, link = null }) => {
  const [result] = await pool.query(
    `INSERT INTO notifications (user_id, type, title, message, link)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, type, title, message, link]
  );
  return result.insertId;
};

const findByUser = async (userId, unreadOnly = false) => {
  const where = unreadOnly ? 'WHERE user_id = ? AND is_read = 0' : 'WHERE user_id = ?';
  const [rows] = await pool.query(
    `SELECT id, type, title, message, link, is_read, created_at
     FROM notifications ${where}
     ORDER BY created_at DESC LIMIT 100`,
    [userId]
  );
  return rows;
};

const countUnread = async (userId) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return rows[0]?.count || 0;
};

const markRead = async (notificationId, userId) => {
  const [result] = await pool.query(
    `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
    [notificationId, userId]
  );
  return result.affectedRows > 0;
};

const markAllRead = async (userId) => {
  const [result] = await pool.query(
    `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return result.affectedRows;
};

const deleteOld = async (userId) => {
  const [result] = await pool.query(
    `DELETE FROM notifications WHERE user_id = ? AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)`,
    [userId]
  );
  return result.affectedRows;
};

module.exports = { createNotification, findByUser, countUnread, markRead, markAllRead, deleteOld };