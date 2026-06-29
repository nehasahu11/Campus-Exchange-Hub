const { pool } = require('../config/db');

const addToWishlist = async (userId, productId) => {
  try {
    const [result] = await pool.query(
      `INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)`,
      [userId, productId]
    );
    return result.insertId;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return false;
    throw err;
  }
};

const removeFromWishlist = async (userId, productId) => {
  const [result] = await pool.query(
    `DELETE FROM wishlist WHERE user_id = ? AND product_id = ?`,
    [userId, productId]
  );
  return result.affectedRows > 0;
};

const isWishlisted = async (userId, productId) => {
  const [rows] = await pool.query(
    `SELECT id FROM wishlist WHERE user_id = ? AND product_id = ? LIMIT 1`,
    [userId, productId]
  );
  return rows.length > 0;
};

const getWishlistByUser = async (userId) => {
  const [rows] = await pool.query(`
    SELECT
      w.id AS wishlist_id, w.created_at AS wishlisted_at,
      p.id, p.seller_id, p.title, p.price, p.listing_type, p.condition_type,
      p.is_available, p.location, p.views, p.created_at,
      c.name AS category_name, c.slug AS category_slug,
      u.name AS seller_name, u.avatar_url AS seller_avatar,
      pi.image_url AS primary_image,
      1 AS is_wishlisted,
      ROUND(AVG(r.rating), 1) AS avg_rating
    FROM wishlist w
    JOIN products p       ON p.id          = w.product_id
    JOIN categories c     ON c.id          = p.category_id
    JOIN users u          ON u.id          = p.seller_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
    LEFT JOIN reviews r         ON r.product_id  = p.id
    WHERE w.user_id = ?
    GROUP BY w.id, p.id, c.name, c.slug, u.name, u.avatar_url, pi.image_url
    ORDER BY w.created_at DESC
  `, [userId]);
  return rows;
};

const getWishlistCount = async (userId) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count FROM wishlist WHERE user_id = ?`,
    [userId]
  );
  return rows[0]?.count || 0;
};

const getWishlistedProductIds = async (userId) => {
  const [rows] = await pool.query(
    `SELECT product_id FROM wishlist WHERE user_id = ?`,
    [userId]
  );
  return rows.map(r => r.product_id);
};

const clearWishlist = async (userId) => {
  const [result] = await pool.query(
    `DELETE FROM wishlist WHERE user_id = ?`,
    [userId]
  );
  return result.affectedRows;
};

module.exports = {
  addToWishlist, removeFromWishlist, isWishlisted,
  getWishlistByUser, getWishlistCount, getWishlistedProductIds, clearWishlist,
};