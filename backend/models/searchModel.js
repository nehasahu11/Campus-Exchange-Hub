const { pool } = require('../config/db');

/**
 * Full-text + keyword search across products.
 *
 * Uses MySQL FULLTEXT index on (title, description) when a keyword
 * is supplied, falling back to a LIKE scan for short queries.
 * All filter parameters are optional and combined with AND.
 *
 * @param {Object} options
 * @returns {{ results: Array, total: number }}
 */
const searchProducts = async ({
  keyword        = '',
  listing_types  = [],   // array e.g. ['sell','rent']
  category_ids   = [],   // array of numeric ids
  conditions     = [],   // array e.g. ['new','good']
  min_price,
  max_price,
  sort           = 'relevance',
  limit          = 12,
  offset         = 0,
  viewer_user_id = null,
}) => {
  const conditions_sql = [];
  const params         = [];

  // Always restrict to available listings on the search page
  conditions_sql.push('p.is_available = 1');

  // ── Keyword ──
  const useFulltext = keyword && keyword.trim().length >= 3;
  const useLike     = keyword && keyword.trim().length > 0 && !useFulltext;

  if (useFulltext) {
    conditions_sql.push(
      `MATCH(p.title, p.description) AGAINST(? IN BOOLEAN MODE)`
    );
    // Append * for prefix matching so "laptop" matches "laptops"
    params.push(`${keyword.trim()}*`);
  } else if (useLike) {
    conditions_sql.push(`(p.title LIKE ? OR p.description LIKE ?)`);
    const likeVal = `%${keyword.trim()}%`;
    params.push(likeVal, likeVal);
  }

  // ── Listing types ──
  if (listing_types.length > 0) {
    conditions_sql.push(
      `p.listing_type IN (${listing_types.map(() => '?').join(',')})`
    );
    params.push(...listing_types);
  }

  // ── Categories ──
  if (category_ids.length > 0) {
    conditions_sql.push(
      `p.category_id IN (${category_ids.map(() => '?').join(',')})`
    );
    params.push(...category_ids.map(Number));
  }

  // ── Conditions ──
  if (conditions.length > 0) {
    conditions_sql.push(
      `p.condition_type IN (${conditions.map(() => '?').join(',')})`
    );
    params.push(...conditions);
  }

  // ── Price range ──
  if (min_price !== undefined && min_price !== null && min_price !== '') {
    conditions_sql.push('p.price >= ?');
    params.push(parseFloat(min_price));
  }
  if (max_price !== undefined && max_price !== null && max_price !== '') {
    conditions_sql.push('p.price <= ?');
    params.push(parseFloat(max_price));
  }

  const whereClause = `WHERE ${conditions_sql.join(' AND ')}`;

  // ── Relevance score column ──
  const relevanceCol = useFulltext
    ? `, MATCH(p.title, p.description) AGAINST(? IN BOOLEAN MODE) AS relevance_score`
    : `, 0 AS relevance_score`;
  const relevanceParam = useFulltext ? [`${keyword.trim()}*`] : [];

  // ── Sort ──
  const sortMap = {
    relevance:  'relevance_score DESC, p.created_at DESC',
    newest:     'p.created_at DESC',
    oldest:     'p.created_at ASC',
    price_asc:  'p.price ASC',
    price_desc: 'p.price DESC',
    popular:    'p.views DESC',
  };
  const orderBy = sortMap[sort] || 'relevance_score DESC, p.created_at DESC';

  // ── Wishlist sub-select ──
  const wishlistSQL = viewer_user_id
    ? `EXISTS(SELECT 1 FROM wishlist w
              WHERE w.product_id = p.id
                AND w.user_id   = ${pool.escape(viewer_user_id)})`
    : '0';

  // ── Main query ──
  const sql = `
    SELECT
      p.id, p.seller_id, p.title, p.price, p.listing_type,
      p.condition_type, p.is_available, p.location,
      p.views, p.created_at,

      c.name AS category_name,
      c.slug AS category_slug,

      u.name       AS seller_name,
      u.avatar_url AS seller_avatar,

      pi.image_url AS primary_image,

      ROUND(AVG(r.rating), 1) AS avg_rating,
      COUNT(DISTINCT r.id)   AS review_count,

      ${wishlistSQL} AS is_wishlisted

      ${relevanceCol}

    FROM   products p
    JOIN   categories     c  ON c.id           = p.category_id
    JOIN   users          u  ON u.id           = p.seller_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
    LEFT JOIN reviews      r  ON r.product_id  = p.id

    ${whereClause}

    GROUP BY
      p.id, c.name, c.slug, u.name, u.avatar_url, pi.image_url

    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;

  // Build final params array:
  // [keyword* for AGAINST (if fulltext), ...filter params,
  //  keyword* for relevance column (if fulltext), limit, offset]
  const finalParams = [...params, ...relevanceParam, limit, offset];

  const [results] = await pool.query(sql, finalParams);

  // ── Count query ──
  const countSql = `
    SELECT COUNT(DISTINCT p.id) AS total
    FROM   products p
    ${whereClause}
  `;
  const [countRows] = await pool.query(countSql, params);

  return {
    results,
    total: countRows[0]?.total || 0,
  };
};

/**
 * Fetch search suggestions for the live autocomplete dropdown.
 * Returns up to 8 distinct product titles that match the prefix.
 *
 * @param {string} prefix
 * @returns {Array<{ id, title, listing_type, price, primary_image }>}
 */
const getSuggestions = async (prefix) => {
  if (!prefix || prefix.trim().length < 2) return [];

  const [rows] = await pool.query(
    `SELECT
       p.id, p.title, p.listing_type, p.price,
       pi.image_url AS primary_image
     FROM   products p
     LEFT JOIN product_images pi
            ON pi.product_id = p.id AND pi.is_primary = 1
     WHERE  p.title       LIKE ?
       AND  p.is_available = 1
     ORDER  BY p.views DESC
     LIMIT  8`,
    [`${prefix.trim()}%`]
  );
  return rows;
};

/**
 * Fetch popular / trending search terms.
 * Returns the top 10 most-viewed product titles as quick suggestions.
 *
 * @returns {Array<string>}
 */
const getPopularSearches = async () => {
  const [rows] = await pool.query(
    `SELECT DISTINCT p.title
     FROM   products p
     WHERE  p.is_available = 1
     ORDER  BY p.views DESC
     LIMIT  10`
  );
  return rows.map(r => r.title);
};

/**
 * Fetch all categories with product counts.
 * Used to show how many listings exist per category in filter sidebar.
 *
 * @returns {Array<{ id, name, icon, slug, product_count }>}
 */
const getCategoriesWithCount = async () => {
  const [rows] = await pool.query(
    `SELECT
       c.id, c.name, c.icon, c.slug,
       COUNT(p.id) AS product_count
     FROM   categories c
     LEFT JOIN products p
            ON p.category_id = c.id AND p.is_available = 1
     GROUP  BY c.id, c.name, c.icon, c.slug
     ORDER  BY c.name ASC`
  );
  return rows;
};

module.exports = {
  searchProducts,
  getSuggestions,
  getPopularSearches,
  getCategoriesWithCount,
};