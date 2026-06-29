const { pool } = require('../config/db');

const createReservation = async ({ product_id, buyer_id, seller_id, pickup_location, pickup_date, pickup_time, notes }) => {
  const [result] = await pool.query(
    `INSERT INTO reservations (product_id, buyer_id, seller_id, pickup_location, pickup_date, pickup_time, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [product_id, buyer_id, seller_id, pickup_location, pickup_date || null, pickup_time || null, notes || null]
  );
  return result.insertId;
};

const findById = async (id) => {
  const [rows] = await pool.query(`
    SELECT
      r.id, r.status, r.pickup_location, r.pickup_date, r.pickup_time, r.notes, r.created_at,
      p.id AS product_id, p.title AS product_title, p.price AS product_price,
      p.listing_type AS product_listing_type, p.is_available AS product_is_available,
      pi.image_url AS product_image,
      buyer.id AS buyer_id, buyer.name AS buyer_name, buyer.email AS buyer_email,
      buyer.phone AS buyer_phone, buyer.avatar_url AS buyer_avatar,
      seller.id AS seller_id, seller.name AS seller_name, seller.email AS seller_email,
      seller.phone AS seller_phone, seller.avatar_url AS seller_avatar
    FROM reservations r
    JOIN products p       ON p.id      = r.product_id
    JOIN users    buyer   ON buyer.id  = r.buyer_id
    JOIN users    seller  ON seller.id = r.seller_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
    WHERE r.id = ? LIMIT 1
  `, [id]);
  return rows[0] || null;
};

const findByBuyer = async (buyerId) => {
  const [rows] = await pool.query(`
    SELECT r.id, r.status, r.pickup_location, r.pickup_date, r.pickup_time, r.notes, r.created_at,
           p.id AS product_id, p.title AS product_title, p.price AS product_price,
           p.listing_type AS product_listing_type, pi.image_url AS product_image,
           seller.id AS seller_id, seller.name AS seller_name,
           seller.avatar_url AS seller_avatar, seller.phone AS seller_phone
    FROM reservations r
    JOIN products p      ON p.id      = r.product_id
    JOIN users    seller ON seller.id = r.seller_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
    WHERE r.buyer_id = ?
    ORDER BY r.created_at DESC
  `, [buyerId]);
  return rows;
};

const findBySeller = async (sellerId) => {
  const [rows] = await pool.query(`
    SELECT r.id, r.status, r.pickup_location, r.pickup_date, r.pickup_time, r.notes, r.created_at,
           p.id AS product_id, p.title AS product_title, p.price AS product_price,
           p.listing_type AS product_listing_type, pi.image_url AS product_image,
           buyer.id AS buyer_id, buyer.name AS buyer_name,
           buyer.avatar_url AS buyer_avatar, buyer.phone AS buyer_phone
    FROM reservations r
    JOIN products p     ON p.id     = r.product_id
    JOIN users    buyer ON buyer.id = r.buyer_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
    WHERE r.seller_id = ?
    ORDER BY r.created_at DESC
  `, [sellerId]);
  return rows;
};

const findActiveReservation = async (buyerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id, status FROM reservations
     WHERE buyer_id = ? AND product_id = ? AND status IN ('pending','confirmed') LIMIT 1`,
    [buyerId, productId]
  );
  return rows[0] || null;
};

const updateStatus = async (id, status) => {
  const [result] = await pool.query(
    `UPDATE reservations SET status = ? WHERE id = ?`,
    [status, id]
  );
  return result.affectedRows > 0;
};

const updatePickupDetails = async (id, { pickup_location, pickup_date, pickup_time, notes }) => {
  await pool.query(
    `UPDATE reservations
     SET pickup_location = COALESCE(?, pickup_location),
         pickup_date     = COALESCE(?, pickup_date),
         pickup_time     = COALESCE(?, pickup_time),
         notes           = COALESCE(?, notes)
     WHERE id = ?`,
    [pickup_location || null, pickup_date || null, pickup_time || null, notes || null, id]
  );
};

const getReservationStats = async (userId) => {
  const [rows] = await pool.query(`
    SELECT
      SUM(CASE WHEN status='pending'   AND (buyer_id=? OR seller_id=?) THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status='confirmed' AND (buyer_id=? OR seller_id=?) THEN 1 ELSE 0 END) AS confirmed,
      SUM(CASE WHEN status='completed' AND (buyer_id=? OR seller_id=?) THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN status='cancelled' AND (buyer_id=? OR seller_id=?) THEN 1 ELSE 0 END) AS cancelled
    FROM reservations WHERE buyer_id=? OR seller_id=?
  `, [userId,userId,userId,userId,userId,userId,userId,userId,userId,userId]);
  return rows[0] || { pending:0, confirmed:0, completed:0, cancelled:0 };
};

module.exports = {
  createReservation, findById, findByBuyer, findBySeller,
  findActiveReservation, updateStatus, updatePickupDetails, getReservationStats,
};