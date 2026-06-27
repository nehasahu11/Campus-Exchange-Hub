const { pool } = require('../config/db');

/* ─────────────────────────────────────────────────────────
   CREATE
───────────────────────────────────────────────────────── */

/**
 * Insert a new product listing.
 * @returns {number} insertId
 */
const createProduct = async ({
  seller_id,
  category_id,
  title,
  description,
  price,
  listing_type,
  condition_type,
  location,
}) => {
  const [result] = await pool.query(
    `INSERT INTO products
       (seller_id, category_id, title, description, price, listing_type, condition_type, location)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [seller_id, category_id, title, description, price, listing_type, condition_type, location || null]
  );
  return result.insertId;
};

/**
 * Insert a product image record.
 * @param {number}  productId
 * @param {string}  imageUrl    Cloudinary secure_url
 * @param {string}  publicId    Cloudinary public_id
 * @param {boolean} isPrimary   true for the first/cover image
 */
const addProductImage = async (productId, imageUrl, publicId, isPrimary = false) => {
  const [result] = await pool.query(
    `INSERT INTO product_images (product_id, image_url, public_id, is_primary)
     VALUES (?, ?, ?, ?)`,
    [productId, imageUrl, publicId, isPrimary ? 1 : 0]
  );
  return result.insertId;
};

/* ─────────────────────────────────────────────────────────
   READ — single product
───────────────────────────────────────────────────────── */

/**
 * Fetch a single product with full detail:
 * seller info, category, images, avg rating, review count.
 */
const findById = async (productId, viewerUserId = null) => {
  const [rows] = await pool.query(
    `SELECT
       p.id, p.seller_id, p.title, p.description, p.price,
       p.listing_type, p.condition_type, p.is_available,
       p.location, p.views, p.created_at, p.updated_at,

       c.id   AS category_id,
       c.name AS category_name,
       c.slug AS category_slug,

       u.name       AS seller_name,
       u.college    AS seller_college,
       u.avatar_url AS seller_avatar,
       u.phone      AS seller_phone,

       ROUND(AVG(r.rating), 1) AS avg_rating,
       COUNT(DISTINCT r.id)   AS review_count,

       /* Is this product in the viewer's wishlist? */
       ${viewerUserId
         ? `EXISTS(SELECT 1 FROM wishlist w WHERE w.product_id = p.id AND w.user_id = ${pool.escape(viewerUserId)})`
         : '0'
       } AS is_wishlisted

     FROM products p
     JOIN categories c ON c.id = p.category_id
     JOIN users      u ON u.id = p.seller_id
     LEFT JOIN reviews r ON r.product_id = p.id
     WHERE p.id = ?
     GROUP BY p.id, c.id, u.id`,
    [productId]
  );

  if (rows.length === 0) return null;

  const product = rows[0];

  // Fetch all images for this product
  const [images] = await pool.query(
    `SELECT id, image_url, public_id, is_primary
     FROM product_images
     WHERE product_id = ?
     ORDER BY is_primary DESC, id ASC`,
    [productId]
  );

  product.images       = images;
  product.primary_image = images.find(i => i.is_primary)?.image_url
                         || images[0]?.image_url
                         || null;

  return product;
};

/* ─────────────────────────────────────────────────────────
   READ — listing pages (browse / my listings)
───────────────────────────────────────────────────────── */

/**
 * Fetch a paginated list of products with optional filters.
 *
 * @param {Object} filters
 *   listing_type, category_id, condition_type,
 *   min_price, max_price, seller_id, is_available,
 *   sort, limit, offset, viewer_user_id
 * @returns {{ products: Array, total: number }}
 */
const findAll = async (filters = {}) => {
  const {
    listing_type,
    category_id,
    condition_type,
    min_price,
    max_price,
    seller_id,
    is_available = 1,   // default to available only
    sort         = 'newest',
    limit        = 12,
    offset       = 0,
    viewer_user_id,
  } = filters;

  const conditions = [];
  const params     = [];

  if (is_available !== undefined && is_available !== '') {
    conditions.push('p.is_available = ?');
    params.push(parseInt(is_available));
  }

  if (listing_type) {
    conditions.push('p.listing_type = ?');
    params.push(listing_type);
  }

  if (category_id) {
    conditions.push('p.category_id = ?');
    params.push(category_id);
  }

  if (condition_type) {
    // Can be a single value or comma-separated list
    const conds = String(condition_type).split(',').map(s => s.trim()).filter(Boolean);
    if (conds.length === 1) {
      conditions.push('p.condition_type = ?');
      params.push(conds[0]);
    } else if (conds.length > 1) {
      conditions.push(`p.condition_type IN (${conds.map(() => '?').join(',')})`);
      params.push(...conds);
    }
  }

  if (min_price !== undefined && min_price !== '') {
    conditions.push('p.price >= ?');
    params.push(parseFloat(min_price));
  }

  if (max_price !== undefined && max_price !== '') {
    conditions.push('p.price <= ?');
    params.push(parseFloat(max_price));
  }

  if (seller_id) {
    conditions.push('p.seller_id = ?');
    params.push(seller_id);
  }

  const whereClause = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  // Sorting
  const sortMap = {
    newest:     'p.created_at DESC',
    oldest:     'p.created_at ASC',
    price_asc:  'p.price ASC',
    price_desc: 'p.price DESC',
    popular:    'p.views DESC',
  };
  const orderBy = sortMap[sort] || 'p.created_at DESC';

  // Wishlist sub-select
  const wishlistSQL = viewer_user_id
    ? `EXISTS(SELECT 1 FROM wishlist w WHERE w.product_id = p.id AND w.user_id = ${pool.escape(viewer_user_id)})`
    : '0';

  const sql = `
    SELECT
      p.id, p.seller_id, p.title, p.price, p.listing_type,
      p.condition_type, p.is_available, p.location, p.views, p.created_at,

      c.name AS category_name,

      u.name       AS seller_name,
      u.avatar_url AS seller_avatar,

      pi.image_url AS primary_image,

      ROUND(AVG(r.rating), 1) AS avg_rating,
      COUNT(DISTINCT r.id)   AS review_count,

      ${wishlistSQL} AS is_wishlisted

    FROM products p
    JOIN categories c ON c.id = p.category_id
    JOIN users      u ON u.id = p.seller_id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
    LEFT JOIN reviews         r  ON r.product_id  = p.id

    ${whereClause}
    GROUP BY p.id, c.name, u.name, u.avatar_url, pi.image_url
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;

  params.push(parseInt(limit), parseInt(offset));

  const [products] = await pool.query(sql, params);

  // Count query for pagination
  const countSql = `
    SELECT COUNT(DISTINCT p.id) AS total
    FROM products p
    ${whereClause}
  `;

  const [countRows] = await pool.query(countSql, params.slice(0, params.length - 2));

  return {
    products,
    total: countRows[0]?.total || 0,
  };
};

/* ─────────────────────────────────────────────────────────
   READ — categories
───────────────────────────────────────────────────────── */

const getAllCategories = async () => {
  const [rows] = await pool.query(
    `SELECT id, name, icon, slug FROM categories ORDER BY name ASC`
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   READ — related products
───────────────────────────────────────────────────────── */

/**
 * Fetch products in the same category,
 * excluding the current product and the same seller.
 */
const findRelated = async (productId, categoryId, sellerId, limit = 4) => {
  const [rows] = await pool.query(
    `SELECT
       p.id, p.title, p.price, p.listing_type, p.condition_type,
       p.is_available,
       c.name AS category_name,
       u.name AS seller_name, u.avatar_url AS seller_avatar,
       pi.image_url AS primary_image
     FROM products p
     JOIN categories c ON c.id = p.category_id
     JOIN users      u ON u.id = p.seller_id
     LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
     WHERE p.category_id = ?
       AND p.id        != ?
       AND p.seller_id != ?
       AND p.is_available = 1
     ORDER BY p.created_at DESC
     LIMIT ?`,
    [categoryId, productId, sellerId, limit]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   UPDATE
───────────────────────────────────────────────────────── */

/**
 * Update product fields.
 * Only updates columns that are provided (non-null).
 */
const updateProduct = async (productId, {
  title,
  description,
  price,
  listing_type,
  condition_type,
  category_id,
  location,
}) => {
  const [result] = await pool.query(
    `UPDATE products
     SET title          = COALESCE(?, title),
         description    = COALESCE(?, description),
         price          = COALESCE(?, price),
         listing_type   = COALESCE(?, listing_type),
         condition_type = COALESCE(?, condition_type),
         category_id    = COALESCE(?, category_id),
         location       = COALESCE(?, location)
     WHERE id = ?`,
    [
      title          || null,
      description    || null,
      price          !== undefined ? price : null,
      listing_type   || null,
      condition_type || null,
      category_id    || null,
      location       || null,
      productId,
    ]
  );
  return result.affectedRows > 0;
};

/**
 * Toggle a product's availability status.
 */
const setAvailability = async (productId, isAvailable) => {
  const [result] = await pool.query(
    `UPDATE products SET is_available = ? WHERE id = ?`,
    [isAvailable ? 1 : 0, productId]
  );
  return result.affectedRows > 0;
};

/**
 * Increment the product's view counter.
 * Called every time a product detail page is loaded.
 */
const incrementViews = async (productId) => {
  await pool.query(
    `UPDATE products SET views = views + 1 WHERE id = ?`,
    [productId]
  );
};

/* ─────────────────────────────────────────────────────────
   UPDATE — images
───────────────────────────────────────────────────────── */

/**
 * Delete a single image record by its id.
 * Returns the public_id so the caller can delete from Cloudinary.
 */
const deleteProductImage = async (imageId, productId) => {
  const [rows] = await pool.query(
    `SELECT id, public_id, is_primary FROM product_images WHERE id = ? AND product_id = ?`,
    [imageId, productId]
  );

  if (rows.length === 0) return null;

  await pool.query(`DELETE FROM product_images WHERE id = ?`, [imageId]);

  // If the deleted image was primary, promote the next one
  if (rows[0].is_primary) {
    await pool.query(
      `UPDATE product_images
       SET is_primary = 1
       WHERE product_id = ?
       ORDER BY id ASC
       LIMIT 1`,
      [productId]
    );
  }

  return rows[0];
};

/**
 * Set a specific image as the primary image for a product.
 */
const setPrimaryImage = async (imageId, productId) => {
  await pool.query(
    `UPDATE product_images SET is_primary = 0 WHERE product_id = ?`,
    [productId]
  );
  await pool.query(
    `UPDATE product_images SET is_primary = 1 WHERE id = ? AND product_id = ?`,
    [imageId, productId]
  );
};

/**
 * Get all image records for a product.
 */
const getProductImages = async (productId) => {
  const [rows] = await pool.query(
    `SELECT id, image_url, public_id, is_primary
     FROM product_images
     WHERE product_id = ?
     ORDER BY is_primary DESC, id ASC`,
    [productId]
  );
  return rows;
};

/* ─────────────────────────────────────────────────────────
   DELETE
───────────────────────────────────────────────────────── */

/**
 * Hard-delete a product by id.
 * All child records (images, wishlist, reservations, reviews, etc.)
 * are removed by the ON DELETE CASCADE foreign keys in schema.sql.
 * Returns all image public_ids so the controller can delete from Cloudinary.
 */
const deleteProduct = async (productId) => {
  // Fetch images before deleting so we can clean up Cloudinary
  const images = await getProductImages(productId);

  await pool.query(`DELETE FROM products WHERE id = ?`, [productId]);

  return images; // caller deletes from Cloudinary
};

/**
 * Verify a product belongs to a specific seller.
 * Used to authorise edit/delete operations.
 */
const isOwner = async (productId, sellerId) => {
  const [rows] = await pool.query(
    `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
    [productId, sellerId]
  );
  return rows.length > 0;
};

module.exports = {
  createProduct,
  addProductImage,
  findById,
  findAll,
  getAllCategories,
  findRelated,
  updateProduct,
  setAvailability,
  incrementViews,
  deleteProductImage,
  setPrimaryImage,
  getProductImages,
  deleteProduct,
  isOwner,
};