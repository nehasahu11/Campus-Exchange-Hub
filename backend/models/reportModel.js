const { pool } = require('../config/db');

const createReport = async ({ reporter_id, reported_product_id, reported_user_id, reason, description }) => {
  const [result] = await pool.query(
    `INSERT INTO reports (reporter_id, reported_product_id, reported_user_id, reason, description)
     VALUES (?,?,?,?,?)`,
    [reporter_id, reported_product_id || null, reported_user_id || null, reason, description || null]
  );
  return result.insertId;
};

const findById = async (id) => {
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS reporter_name FROM reports r JOIN users u ON u.id=r.reporter_id WHERE r.id=? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

const findByReporter = async (reporterId) => {
  const [rows] = await pool.query(`
    SELECT r.id, r.reason, r.description, r.status, r.created_at,
           p.id AS reported_product_id, p.title AS reported_product_title,
           ru.id AS reported_user_id, ru.name AS reported_user_name
    FROM reports r
    LEFT JOIN products p  ON p.id=r.reported_product_id
    LEFT JOIN users    ru ON ru.id=r.reported_user_id
    WHERE r.reporter_id=? ORDER BY r.created_at DESC
  `, [reporterId]);
  return rows;
};

const hasAlreadyReportedProduct = async (reporterId, productId) => {
  const [rows] = await pool.query(
    `SELECT id FROM reports WHERE reporter_id=? AND reported_product_id=? AND status NOT IN ('dismissed') LIMIT 1`,
    [reporterId, productId]
  );
  return rows.length > 0;
};

const hasAlreadyReportedUser = async (reporterId, userId) => {
  const [rows] = await pool.query(
    `SELECT id FROM reports WHERE reporter_id=? AND reported_user_id=? AND status NOT IN ('dismissed') LIMIT 1`,
    [reporterId, userId]
  );
  return rows.length > 0;
};

module.exports = { createReport, findById, findByReporter, hasAlreadyReportedProduct, hasAlreadyReportedUser };