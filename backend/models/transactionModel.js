const { pool } = require('../config/db');

/* ─────────────────────────────────────────────────────────
   READ — all transactions for a user
───────────────────────────────────────────────────────── */

/**
 * Fetch all transactions for a user (as buyer or seller).
 * Supports filtering by transaction_type.
 * Returns enriched rows with product title, image, and
 * the other party's name.
 *
 * @param {number} userId
 * @param {Object} filters
 *   transaction_type — sale | rent | exchange | donation | null (all)
 *   limit            — max rows
 *   offset           — pagination offset
 * @returns {{ transactions: Array, total: number }}
 */
const findByUser = async (userId, {
  transaction_type = null,
  limit            = 20,
  offset           = 0,
} = {}) => {
  const conditions = ['(t.buyer_id = ? OR t.seller_id = ?)'];
  const params     = [userId, userId];

  if (transaction_type && transaction_type !== 'all') {
    conditions.push('t.transaction_type = ?');
    params.push(transaction_type);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const sql = `
    SELECT
      t.id, t.transaction_type, t.amount,
      t.status, t.completed_at,
      t.buyer_id, t.seller_id,

      p.id           AS product_id,
      p.title        AS product_title,
      p.listing_type AS product_listing_type,

      pi.image_url   AS product_image,

      buyer.id         AS buyer_id_ref,
      buyer.name       AS buyer_name,
      buyer.avatar_url AS buyer_avatar,

      seller.id         AS seller_id_ref,
      seller.name       AS seller_name,
      seller.avatar_url AS seller_avatar,

      /* Role from this user's perspective */
      CASE WHEN t.seller_id = ? THEN 'seller' ELSE 'buyer' END AS user_role

    FROM transactions t
    JOIN products p      ON p.id      = t.product_id
    JOIN users    buyer  ON buyer.id  = t.buyer_id
    JOIN users    seller ON seller.id = t.seller_id
    LEFT JOIN product_images pi
           ON pi.product_id = t.product_id AND pi.is_primary = 1

    ${whereClause}

    ORDER BY t.completed_at DESC
    LIMIT ? OFFSET ?
  `;

  params.unshift(userId); // for CASE WHEN
  params.push(parseInt(limit), parseInt(offset));

  const [transactions] = await pool.query(sql, params);

  // Count query
  const countParams  = [userId, userId, ...(transaction_type && transaction_type !== 'all' ? [transaction_type] : [])];
  const [countRows]  = await pool.query(
    `SELECT COUNT(*) AS total FROM transactions t ${whereClause}`,
    countParams
  );

  return {
    transactions,
    total: countRows[0]?.total || 0,
  };
};

/* ─────────────────────────────────────────────────────────
   READ — single transaction
───────────────────────────────────────────────────────── */

const findById = async (transactionId, userId) => {
  const [rows] = await pool.query(
    `SELECT
       t.id, t.transaction_type, t.amount, t.status, t.completed_at,
       t.buyer_id, t.seller_id,

       p.id    AS product_id,
       p.title AS product_title,
       p.listing_type AS product_listing_type,
       pi.image_url   AS product_image,

       buyer.name       AS buyer_name,
       buyer.avatar_url AS buyer_avatar,
       buyer.college    AS buyer_college,

       seller.name       AS seller_name,
       seller.avatar_url AS seller_avatar,
       seller.college    AS seller_college,

       r.id              AS reservation_id,
       r.pickup_location,
       r.pickup_date,
       r.pickup_time

     FROM transactions t
     JOIN products p      ON p.id      = t.product_id
     JOIN users    buyer  ON buyer.id  = t.buyer_id
     JOIN users    seller ON seller.id = t.seller_id
     LEFT JOIN product_images pi ON pi.product_id = t.product_id AND pi.is_primary = 1
     LEFT JOIN reservations   r  ON r.id = t.reservation_id
     WHERE t.id = ?
       AND (t.buyer_id = ? OR t.seller_id = ?)
     LIMIT 1`,
    [transactionId, userId, userId]
  );
  return rows[0] || null;
};

/* ─────────────────────────────────────────────────────────
   STATS — aggregated for dashboard / profile
───────────────────────────────────────────────────────── */

/**
 * Returns total earnings (as seller), total spent (as buyer),
 * and counts per transaction type.
 */
const getTransactionStats = async (userId) => {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*) AS total_transactions,

       SUM(CASE WHEN seller_id = ? AND transaction_type != 'donation'
                THEN amount ELSE 0 END) AS total_earned,

       SUM(CASE WHEN buyer_id  = ? AND transaction_type NOT IN ('donation','exchange')
                THEN amount ELSE 0 END) AS total_spent,

       SUM(CASE WHEN transaction_type = 'sale' THEN 1 ELSE 0 END)     AS sales,
       SUM(CASE WHEN transaction_type = 'rent' THEN 1 ELSE 0 END)     AS rentals,
       SUM(CASE WHEN transaction_type = 'exchange'  THEN 1 ELSE 0 END) AS exchanges,
       SUM(CASE WHEN transaction_type = 'donation'  THEN 1 ELSE 0 END) AS donations

     FROM transactions
     WHERE buyer_id = ? OR seller_id = ?`,
    [userId, userId, userId, userId]
  );
  return rows[0] || {
    total_transactions: 0,
    total_earned:       0,
    total_spent:        0,
    sales:              0,
    rentals:            0,
    exchanges:          0,
    donations:          0,
  };
};

module.exports = {
  findByUser,
  findById,
  getTransactionStats,
};