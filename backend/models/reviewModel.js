const { pool } = require('../config/db');

/* ─────────────────────────────────────────────────────────
   CREATE
───────────────────────────────────────────────────────── */

/**
 * Insert a new review.
 * The unique constraint (product_id, reviewer_id) in the schema
 * prevents duplicate reviews — the controller checks this first.
 *
 * @returns {number} insertId
 */
const createReview = async ({ product_id, reviewer_id, seller_id, rating, comment }) => {
  const [result] = await pool.query(
    `INSERT INTO reviews (product_id, reviewer_id, seller_id, rating, comment)
     VALUES (?, ?, ?, ?, ?)`,
    [product_id, reviewer_id, seller_id, rating, comment || null]
  );
  return result.insertId;
};

/* ─────────────────────────────────────────────────────────
   READ — reviews for a product
───────────────────────────────────────────────────────── */

/**
 * Fetch all reviews for a product, newest first.
 * Includes reviewer name + avatar.
 */
const findByProduct = async (productId) => {
  const [rows] = await pool.query(
    `SELECT
       r.id, r.product_id, r.reviewer_id, r.seller_id,
       r.rating, r.comment, r.created_at,
       u.name       AS reviewer_name,
       u.avatar_url AS reviewer_avatar,
       u.college    AS reviewer_college
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     WHERE r.product_id = ?
     ORDER BY r.created_at DESC`,
    [productId]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   READ — reviews about a seller
───────────────────────────────────────────────────────── */

/**
 * Fetch all reviews where the given user is the seller.
 * Used on the public profile page.
 * Includes product title so each review has context.
 */
const findBySeller = async (sellerId, limit = 20) => {
  const [rows] = await pool.query(
    `SELECT
       r.id, r.product_id, r.rating, r.comment, r.created_at,
       u.name       AS reviewer_name,
       u.avatar_url AS reviewer_avatar,
       p.title      AS product_title
     FROM reviews r
     JOIN users    u ON u.id = r.reviewer_id
     JOIN products p ON p.id = r.product_id
     WHERE r.seller_id = ?
     ORDER BY r.created_at DESC
     LIMIT ?`,
    [sellerId, limit]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   READ — reviews written by a user
───────────────────────────────────────────────────────── */

/**
 * Fetch all reviews the given user has written.
 * Used on the profile page — "Reviews I've Given" tab.
 */
const findByReviewer = async (reviewerId) => {
  const [rows] = await pool.query(
    `SELECT
       r.id, r.product_id, r.rating, r.comment, r.created_at,
       s.name       AS seller_name,
       s.avatar_url AS seller_avatar,
       p.title      AS product_title
     FROM reviews r
     JOIN users    s ON s.id = r.seller_id
     JOIN products p ON p.id = r.product_id
     WHERE r.reviewer_id = ?
     ORDER BY r.created_at DESC`,
    [reviewerId]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   READ — aggregated rating for a product
───────────────────────────────────────────────────────── */

/**
 * Get the average rating and total review count for a product.
 * Also returns the breakdown: how many 1-star, 2-star, ... 5-star.
 */
const getProductRatingSummary = async (productId) => {
  const [rows] = await pool.query(
    `SELECT
       ROUND(AVG(rating), 1)    AS avg_rating,
       COUNT(*)                 AS total_reviews,
       SUM(rating = 5)          AS five_star,
       SUM(rating = 4)          AS four_star,
       SUM(rating = 3)          AS three_star,
       SUM(rating = 2)          AS two_star,
       SUM(rating = 1)          AS one_star
     FROM reviews
     WHERE product_id = ?`,
    [productId]
  );
  return rows[0] || {
    avg_rating:    null,
    total_reviews: 0,
    five_star:     0,
    four_star:     0,
    three_star:    0,
    two_star:      0,
    one_star:      0,
  };
};

/* ─────────────────────────────────────────────────────────
   READ — aggregated rating for a seller
───────────────────────────────────────────────────────── */

/**
 * Get the average rating and total review count for a seller
 * across all their products.
 */
const getSellerRatingSummary = async (sellerId) => {
  const [rows] = await pool.query(
    `SELECT
       ROUND(AVG(rating), 1) AS avg_rating,
       COUNT(*)              AS total_reviews,
       SUM(rating = 5)       AS five_star,
       SUM(rating = 4)       AS four_star,
       SUM(rating = 3)       AS three_star,
       SUM(rating = 2)       AS two_star,
       SUM(rating = 1)       AS one_star
     FROM reviews
     WHERE seller_id = ?`,
    [sellerId]
  );
  return rows[0] || {
    avg_rating:    null,
    total_reviews: 0,
    five_star:     0,
    four_star:     0,
    three_star:    0,
    two_star:      0,
    one_star:      0,
  };
};

/* ─────────────────────────────────────────────────────────
   READ — duplicate check
───────────────────────────────────────────────────────── */

/**
 * Check whether a reviewer has already submitted a review
 * for a specific product.
 * @returns {Object|null}
 */
const findExistingReview = async (reviewerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id, rating, comment FROM reviews
     WHERE reviewer_id = ? AND product_id = ?
     LIMIT 1`,
    [reviewerId, productId]
  );
  return rows[0] || null;
};

/* ─────────────────────────────────────────────────────────
   READ — eligibility check
───────────────────────────────────────────────────────── */

/**
 * Check whether a user is eligible to review a product.
 * Eligibility: the user must have a completed reservation
 * where they were the buyer for this product.
 *
 * @returns {boolean}
 */
const isEligibleToReview = async (reviewerId, productId) => {
  const [rows] = await pool.query(
    `SELECT r.id FROM reservations r
     WHERE r.buyer_id   = ?
       AND r.product_id = ?
       AND r.status     = 'completed'
     LIMIT 1`,
    [reviewerId, productId]
  );
  return rows.length > 0;
};

/* ─────────────────────────────────────────────────────────
   UPDATE
───────────────────────────────────────────────────────── */

/**
 * Update an existing review (within the edit window).
 */
const updateReview = async (reviewId, reviewerId, { rating, comment }) => {
  const [result] = await pool.query(
    `UPDATE reviews
     SET rating  = COALESCE(?, rating),
         comment = COALESCE(?, comment)
     WHERE id          = ?
       AND reviewer_id = ?`,
    [rating || null, comment !== undefined ? comment : null, reviewId, reviewerId]
  );
  return result.affectedRows > 0;
};

/* ─────────────────────────────────────────────────────────
   DELETE
───────────────────────────────────────────────────────── */

/**
 * Delete a review.
 * Reviewer can delete their own review.
 */
const deleteReview = async (reviewId, reviewerId) => {
  const [result] = await pool.query(
    `DELETE FROM reviews WHERE id = ? AND reviewer_id = ?`,
    [reviewId, reviewerId]
  );
  return result.affectedRows > 0;
};

/* ─────────────────────────────────────────────────────────
   READ — single review
───────────────────────────────────────────────────────── */

const findById = async (reviewId) => {
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS reviewer_name, u.avatar_url AS reviewer_avatar
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     WHERE r.id = ? LIMIT 1`,
    [reviewId]
  );
  return rows[0] || null;
};

module.exports = {
  createReview,
  findByProduct,
  findBySeller,
  findByReviewer,
  getProductRatingSummary,
  getSellerRatingSummary,
  findExistingReview,
  isEligibleToReview,
  updateReview,
  deleteReview,
  findById,
};