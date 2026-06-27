const { pool } = require('../config/db');

/* ─────────────────────────────────────────────────────────
   BROWSE — available donations
───────────────────────────────────────────────────────── */

/**
 * Fetch available donation listings with full product details,
 * active claim count, and optional wishlist flag.
 *
 * @param {Object} options
 * @returns {{ donations: Array, total: number }}
 */
const getAvailableDonations = async ({
  category_id    = null,
  limit          = 12,
  offset         = 0,
  viewer_user_id = null,
}) => {
  const conditions = [`p.listing_type = 'donate'`, `p.is_available = 1`];
  const params     = [];

  if (category_id) {
    conditions.push('p.category_id = ?');
    params.push(category_id);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  // Wishlist sub-select — only if user is logged in
  const wishlistSQL = viewer_user_id
    ? `EXISTS(SELECT 1 FROM wishlist w
              WHERE w.product_id = p.id
                AND w.user_id   = ${pool.escape(viewer_user_id)})`
    : '0';

  const sql = `
    SELECT
      p.id, p.seller_id, p.title, p.description,
      p.condition_type, p.is_available,
      p.location, p.views, p.created_at,
      p.listing_type,
      0 AS price,

      c.name AS category_name,
      c.slug AS category_slug,
      c.icon AS category_icon,

      u.name       AS seller_name,
      u.avatar_url AS seller_avatar,
      u.college    AS seller_college,

      pi.image_url AS primary_image,

      ${wishlistSQL} AS is_wishlisted,

      /* How many people have already claimed / are waiting */
      (SELECT COUNT(*) FROM reservations r
       WHERE r.product_id = p.id
         AND r.status IN ('pending','confirmed')) AS active_claims

    FROM products p
    JOIN categories c ON c.id = p.category_id
    JOIN users      u ON u.id = p.seller_id
    LEFT JOIN product_images pi
           ON pi.product_id = p.id AND pi.is_primary = 1

    ${whereClause}

    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `;

  params.push(parseInt(limit), parseInt(offset));
  const [donations] = await pool.query(sql, params);

  // Count for pagination
  const countSql    = `SELECT COUNT(*) AS total FROM products p ${whereClause}`;
  const [countRows] = await pool.query(countSql, params.slice(0, params.length - 2));

  return { donations, total: countRows[0]?.total || 0 };
};

/* ─────────────────────────────────────────────────────────
   HISTORY — items I've donated (as the listing owner / seller)
───────────────────────────────────────────────────────── */

/**
 * All items the user has listed as donations, with claim status summary.
 */
const getDonationsGiven = async (sellerId) => {
  const [rows] = await pool.query(
    `SELECT
       p.id, p.title, p.condition_type, p.is_available, p.created_at, p.views,
       c.name AS category_name,
       pi.image_url AS primary_image,

       /* Count of successful handoffs */
       (SELECT COUNT(*) FROM reservations r
        WHERE r.product_id = p.id AND r.status = 'completed') AS times_donated,

       /* Active pending / confirmed claims */
       (SELECT COUNT(*) FROM reservations r
        WHERE r.product_id = p.id
          AND r.status IN ('pending','confirmed'))             AS active_claims,

       /* Latest claimer info */
       (SELECT u2.name FROM reservations r2
        JOIN users u2 ON u2.id = r2.buyer_id
        WHERE r2.product_id = p.id AND r2.status IN ('pending','confirmed')
        ORDER BY r2.created_at DESC LIMIT 1)                  AS latest_claimer_name

     FROM products p
     LEFT JOIN categories     c  ON c.id          = p.category_id
     LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
     WHERE p.seller_id    = ?
       AND p.listing_type = 'donate'
     ORDER BY p.created_at DESC`,
    [sellerId]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   HISTORY — items I've claimed (as buyer)
───────────────────────────────────────────────────────── */

/**
 * All donation reservations (claims) where the user is the buyer.
 * Includes every status so they can see pending → completed history.
 */
const getDonationsReceived = async (buyerId) => {
  const [rows] = await pool.query(
    `SELECT
       r.id          AS reservation_id,
       r.status,
       r.pickup_location,
       r.pickup_date,
       r.pickup_time,
       r.notes,
       r.created_at  AS claimed_at,
       r.updated_at,

       p.id           AS product_id,
       p.title        AS product_title,
       p.condition_type,
       p.location     AS product_location,
       pi.image_url   AS product_image,

       s.id           AS donor_id,
       s.name         AS donor_name,
       s.avatar_url   AS donor_avatar,
       s.college      AS donor_college,
       s.phone        AS donor_phone

     FROM reservations r
     JOIN products p ON p.id = r.product_id AND p.listing_type = 'donate'
     JOIN users    s ON s.id = r.seller_id
     LEFT JOIN product_images pi
            ON pi.product_id = p.id AND pi.is_primary = 1
     WHERE r.buyer_id = ?
     ORDER BY r.created_at DESC`,
    [buyerId]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   STATS — donation summary for dashboard / profile
───────────────────────────────────────────────────────── */

/**
 * Returns 4 counters for the donation module dashboard card.
 */
const getDonationStats = async (userId) => {
  const [rows] = await pool.query(
    `SELECT
       /* Items I posted as donations */
       (SELECT COUNT(*) FROM products
        WHERE seller_id = ? AND listing_type = 'donate') AS items_listed,

       /* Items I actually handed off (completed transaction type=donation) */
       (SELECT COUNT(*) FROM transactions
        WHERE seller_id = ? AND transaction_type = 'donation') AS items_donated,

       /* Items I received as donations */
       (SELECT COUNT(*) FROM transactions
        WHERE buyer_id  = ? AND transaction_type = 'donation') AS items_received,

       /* My pending / confirmed claims right now */
       (SELECT COUNT(*)
        FROM reservations r
        JOIN products p ON p.id = r.product_id AND p.listing_type = 'donate'
        WHERE r.buyer_id = ? AND r.status IN ('pending','confirmed')) AS active_claims`,
    [userId, userId, userId, userId]
  );
  return rows[0] || { items_listed: 0, items_donated: 0, items_received: 0, active_claims: 0 };
};

/* ─────────────────────────────────────────────────────────
   GUARD — duplicate claim check
───────────────────────────────────────────────────────── */

/**
 * Check if the user already has an active (pending/confirmed) claim on this product.
 * @returns {boolean}
 */
const hasActiveClaim = async (buyerId, productId) => {
  const [rows] = await pool.query(
    `SELECT id FROM reservations
     WHERE buyer_id   = ?
       AND product_id = ?
       AND status IN ('pending','confirmed')
     LIMIT 1`,
    [buyerId, productId]
  );
  return rows.length > 0;
};

/**
 * Fetch the existing active claim record for a user + product.
 * Returns the reservation row or null.
 */
const getExistingClaim = async (buyerId, productId) => {
  const [rows] = await pool.query(
    `SELECT r.id, r.status, r.pickup_location, r.pickup_date, r.pickup_time
     FROM reservations r
     WHERE r.buyer_id   = ?
       AND r.product_id = ?
       AND r.status IN ('pending','confirmed','completed')
     ORDER BY r.created_at DESC
     LIMIT 1`,
    [buyerId, productId]
  );
  return rows[0] || null;
};

/* ─────────────────────────────────────────────────────────
   TOP DONORS — leaderboard
───────────────────────────────────────────────────────── */

/**
 * Fetch the top 10 donors by number of completed donations.
 * Used for community recognition on the landing / dashboard.
 */
const getTopDonors = async (limit = 10) => {
  const [rows] = await pool.query(
    `SELECT
       u.id, u.name, u.avatar_url, u.college,
       COUNT(t.id) AS total_donated
     FROM transactions t
     JOIN users u ON u.id = t.seller_id
     WHERE t.transaction_type = 'donation'
     GROUP BY u.id, u.name, u.avatar_url, u.college
     ORDER BY total_donated DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
};

module.exports = {
  getAvailableDonations,
  getDonationsGiven,
  getDonationsReceived,
  getDonationStats,
  hasActiveClaim,
  getExistingClaim,
  getTopDonors,
};