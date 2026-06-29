const { pool } = require('../config/db');

const searchProducts = async ({ q, listing_type, category_id, condition_type, price_min, price_max, sort, page, limit, viewer_user_id }) => {
  const { paginate } = require('../utils/helpers');
  const { currentPage, perPage, offset } = paginate(page, limit);

  const conditions = ['p.is_available=1'];
  const params     = [];

  if (q) {
    conditions.push('(MATCH(p.title, p.description) AGAINST(? IN BOOLEAN MODE) OR p.title LIKE ?)');
    params.push(q + '*', `%${q}%`);
  }
  if (listing_type)   { conditions.push('p.listing_type=?');   params.push(listing_type); }
  if (category_id)    { conditions.push('p.category_id=?');    params.push(parseInt(category_id)); }
  if (condition_type) { conditions.push('p.condition_type=?'); params.push(condition_type); }
  if (price_min)      { conditions.push('p.price>=?');         params.push(parseFloat(price_min)); }
  if (price_max)      { conditions.push('p.price<=?');         params.push(parseFloat(price_max)); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  let order = 'ORDER BY p.created_at DESC';
  if (sort === 'price_asc')  order = 'ORDER BY p.price ASC';
  if (sort === 'price_desc') order = 'ORDER BY p.price DESC';

  const wishlistSQL = viewer_user_id
    ? `EXISTS(SELECT 1 FROM wishlist w WHERE w.product_id=p.id AND w.user_id=${pool.escape(viewer_user_id)})`
    : '0';

  const [products] = await pool.query(`
    SELECT p.id, p.seller_id, p.title, p.price, p.listing_type, p.condition_type, p.is_available,
           p.location, p.views, p.created_at,
           c.name AS category_name, c.slug AS category_slug,
           u.name AS seller_name, u.avatar_url AS seller_avatar,
           pi.image_url AS primary_image,
           ${wishlistSQL} AS is_wishlisted,
           ROUND(AVG(r.rating),1) AS avg_rating
    FROM products p
    JOIN categories c ON c.id=p.category_id
    JOIN users u      ON u.id=p.seller_id
    LEFT JOIN product_images pi ON pi.product_id=p.id AND pi.is_primary=1
    LEFT JOIN reviews r         ON r.product_id=p.id
    ${where}
    GROUP BY p.id, c.name, c.slug, u.name, u.avatar_url, pi.image_url
    ${order}
    LIMIT ? OFFSET ?
  `, [...params, perPage, offset]);

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM products p ${where}`,
    params
  );

  return { products, total: countRows[0]?.total || 0, currentPage, perPage };
};

const getSuggestions = async (q) => {
  const [rows] = await pool.query(
    `SELECT title FROM products WHERE title LIKE ? AND is_available=1 LIMIT 8`,
    [`%${q}%`]
  );
  return rows.map(r => r.title);
};

module.exports = { searchProducts, getSuggestions };