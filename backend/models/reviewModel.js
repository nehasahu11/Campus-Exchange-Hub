const { pool } = require('../config/db');

const createReview = async ({ product_id, reviewer_id, seller_id, rating, comment }) => {
  const [result] = await pool.query(
    `INSERT INTO reviews (product_id, reviewer_id, seller_id, rating, comment) VALUES (?,?,?,?,?)`,
    [product_id, reviewer_id, seller_id, rating, comment || null]
  );
  return result.insertId;
};

const findById = async (id) => {
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS reviewer_name, u.avatar_url AS reviewer_avatar
     FROM reviews r JOIN users u ON u.id=r.reviewer_id WHERE r.id=? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

const findByProduct = async (productId) => {
  const [rows] = await pool.query(`
    SELECT r.id, r.reviewer_id, r.rating, r.comment, r.created_at,
           u.name AS reviewer_name, u.avatar_url AS reviewer_avatar, u.college AS reviewer_college
    FROM reviews r JOIN users u ON u.id=r.reviewer_id
    WHERE r.product_id=? ORDER BY r.created_at DESC
  `, [productId]);
  return rows;
};

const findBySeller = async (sellerId) => {
  const [rows] = await pool.query(`
    SELECT r.id, r.product_id, r.rating, r.comment, r.created_at,
           u.name AS reviewer_name, u.avatar_url AS reviewer_avatar,
           p.title AS product_title
    FROM reviews r JOIN users u ON u.id=r.reviewer_id JOIN products p ON p.id=r.product_id
    WHERE r.seller_id=? ORDER BY r.created_at DESC LIMIT 20
  `, [sellerId]);
  return rows;
};

const findByReviewer = async (reviewerId) => {
  const [rows] = await pool.query(`
    SELECT r.id, r.product_id, r.rating, r.comment, r.created_at,
           s.name AS seller_name, p.title AS product_title
    FROM reviews r JOIN users s ON s.id=r.seller_id JOIN products p ON p.id=r.product_id
    WHERE r.reviewer_id=? ORDER BY r.created_at DESC
  `, [reviewerId]);
  return rows;
};

const getRatingSummary = async (field, id) => {
  const [rows] = await pool.query(`
    SELECT ROUND(AVG(rating),1) AS avg_rating, COUNT(*) AS total_reviews,
           SUM(rating=5) AS five_star, SUM(rating=4) AS four_star,
           SUM(rating=3) AS three_star, SUM(rating=2) AS two_star, SUM(rating=1) AS one_star
    FROM reviews WHERE ${field}=?
  `, [id]);
  return rows[0] || { avg_rating:null, total_reviews:0, five_star:0, four_star:0, three_star:0, two_star:0, one_star:0 };
};

const findExistingReview = async (reviewerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id, rating, comment FROM reviews WHERE reviewer_id=? AND product_id=? LIMIT 1`,
    [reviewerId, productId]
  );
  return rows[0] || null;
};

const isEligibleToReview = async (reviewerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id FROM reservations WHERE buyer_id=? AND product_id=? AND status='completed' LIMIT 1`,
    [reviewerId, productId]
  );
  return rows.length > 0;
};

const updateReview = async (id, reviewerId, { rating, comment }) => {
  await pool.query(
    `UPDATE reviews SET rating=COALESCE(?,rating), comment=COALESCE(?,comment) WHERE id=? AND reviewer_id=?`,
    [rating || null, comment !== undefined ? comment : null, id, reviewerId]
  );
};

const deleteReview = async (id, reviewerId) => {
  const [result] = await pool.query(
    `DELETE FROM reviews WHERE id=? AND reviewer_id=?`,
    [id, reviewerId]
  );
  return result.affectedRows > 0;
};

module.exports = {
  createReview, findById, findByProduct, findBySeller, findByReviewer,
  getRatingSummary, findExistingReview, isEligibleToReview, updateReview, deleteReview,
};