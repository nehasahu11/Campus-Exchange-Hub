const { pool } = require('../config/db');

const getAvailableDonations = async ({ category_id = null, limit = 12, offset = 0, viewer_user_id = null }) => {
  const conditions = [`p.listing_type='donate'`, `p.is_available=1`];
  const params     = [];

  if (category_id) { conditions.push('p.category_id=?'); params.push(parseInt(category_id)); }

  const where       = `WHERE ${conditions.join(' AND ')}`;
  const wishlistSQL = viewer_user_id
    ? `EXISTS(SELECT 1 FROM wishlist w WHERE w.product_id=p.id AND w.user_id=${pool.escape(viewer_user_id)})`
    : '0';

  const [donations] = await pool.query(`
    SELECT p.id, p.seller_id, p.title, p.condition_type, p.is_available, p.location, p.views, p.created_at,
           p.listing_type, 0 AS price,
           c.name AS category_name, c.slug AS category_slug,
           u.name AS seller_name, u.avatar_url AS seller_avatar, u.college AS seller_college,
           pi.image_url AS primary_image,
           ${wishlistSQL} AS is_wishlisted,
           (SELECT COUNT(*) FROM reservations r WHERE r.product_id=p.id AND r.status IN ('pending','confirmed')) AS active_claims
    FROM products p
    JOIN categories c ON c.id=p.category_id
    JOIN users u      ON u.id=p.seller_id
    LEFT JOIN product_images pi ON pi.product_id=p.id AND pi.is_primary=1
    ${where}
    ORDER BY p.created_at DESC LIMIT ? OFFSET ?
  `, [...params, parseInt(limit), parseInt(offset)]);

  const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM products p ${where}`, params);
  return { donations, total: countRows[0]?.total || 0 };
};

const hasActiveClaim = async (buyerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id FROM reservations WHERE buyer_id=? AND product_id=? AND status IN ('pending','confirmed') LIMIT 1`,
    [buyerId, productId]
  );
  return rows.length > 0;
};

const getExistingClaim = async (buyerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id, status FROM reservations WHERE buyer_id=? AND product_id=? AND status IN ('pending','confirmed','completed') ORDER BY created_at DESC LIMIT 1`,
    [buyerId, productId]
  );
  return rows[0] || null;
};

const getDonationsGiven = async (sellerId) => {
  const [rows] = await pool.query(`
    SELECT p.id, p.title, p.condition_type, p.is_available, p.created_at, p.views,
           c.name AS category_name, pi.image_url AS primary_image,
           (SELECT COUNT(*) FROM reservations r WHERE r.product_id=p.id AND r.status='completed') AS times_donated,
           (SELECT COUNT(*) FROM reservations r WHERE r.product_id=p.id AND r.status IN ('pending','confirmed')) AS active_claims
    FROM products p
    LEFT JOIN categories c ON c.id=p.category_id
    LEFT JOIN product_images pi ON pi.product_id=p.id AND pi.is_primary=1
    WHERE p.seller_id=? AND p.listing_type='donate'
    ORDER BY p.created_at DESC
  `, [sellerId]);
  return rows;
};

const getDonationsReceived = async (buyerId) => {
  const [rows] = await pool.query(`
    SELECT r.id AS reservation_id, r.status, r.pickup_location, r.pickup_date, r.pickup_time, r.created_at AS claimed_at,
           p.id AS product_id, p.title AS product_title, p.condition_type, pi.image_url AS product_image,
           s.id AS donor_id, s.name AS donor_name, s.avatar_url AS donor_avatar, s.phone AS donor_phone
    FROM reservations r
    JOIN products p ON p.id=r.product_id AND p.listing_type='donate'
    JOIN users    s ON s.id=r.seller_id
    LEFT JOIN product_images pi ON pi.product_id=p.id AND pi.is_primary=1
    WHERE r.buyer_id=? ORDER BY r.created_at DESC
  `, [buyerId]);
  return rows;
};

const getDonationStats = async (userId) => {
  const [rows] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM products WHERE seller_id=? AND listing_type='donate') AS items_listed,
      (SELECT COUNT(*) FROM transactions WHERE seller_id=? AND transaction_type='donation') AS items_donated,
      (SELECT COUNT(*) FROM transactions WHERE buyer_id=?  AND transaction_type='donation') AS items_received,
      (SELECT COUNT(*) FROM reservations r JOIN products p ON p.id=r.product_id AND p.listing_type='donate' WHERE r.buyer_id=? AND r.status IN ('pending','confirmed')) AS active_claims
  `, [userId, userId, userId, userId]);
  return rows[0] || { items_listed:0, items_donated:0, items_received:0, active_claims:0 };
};

const getTopDonors = async (limit = 10) => {
  const [rows] = await pool.query(`
    SELECT u.id, u.name, u.avatar_url, u.college, COUNT(t.id) AS total_donated
    FROM transactions t JOIN users u ON u.id=t.seller_id
    WHERE t.transaction_type='donation'
    GROUP BY u.id, u.name, u.avatar_url, u.college
    ORDER BY total_donated DESC LIMIT ?
  `, [limit]);
  return rows;
};

module.exports = {
  getAvailableDonations, hasActiveClaim, getExistingClaim,
  getDonationsGiven, getDonationsReceived, getDonationStats, getTopDonors,
};