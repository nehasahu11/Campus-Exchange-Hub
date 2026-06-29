const { pool }              = require('../config/db');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const productModel          = require('../models/productModel');
const { successResponse, paginate, sanitizeString } = require('../utils/helpers');

const getCategories = async (req, res, next) => {
  try {
    const categories = await productModel.getAllCategories();
    return res.status(200).json(successResponse('Categories fetched.', { categories }));
  } catch (error) { next(error); }
};

const getProducts = async (req, res, next) => {
  try {
    const { listing_type, category_id, condition_type, price_min, price_max, sort, page, limit, seller_id } = req.query;
    const result = await productModel.findAll({
      listing_type, category_id, condition_type, price_min, price_max,
      sort, page, limit, seller_id, viewer_user_id: req.user?.id || null,
    });

    return res.status(200).json(successResponse('Products fetched.', {
      products: result.products,
      pagination: {
        currentPage: result.currentPage,
        perPage:     result.perPage,
        totalCount:  result.total,
        totalPages:  Math.ceil(result.total / result.perPage),
      },
    }));
  } catch (error) { next(error); }
};

const getMyListings = async (req, res, next) => {
  try {
    const [products] = await pool.query(`
      SELECT p.id, p.title, p.price, p.listing_type, p.condition_type, p.is_available, p.location, p.views, p.created_at,
             c.name AS category_name, pi.image_url AS primary_image
      FROM products p
      LEFT JOIN categories c ON c.id=p.category_id
      LEFT JOIN product_images pi ON pi.product_id=p.id AND pi.is_primary=1
      WHERE p.seller_id=? ORDER BY p.created_at DESC
    `, [req.user.id]);
    return res.status(200).json(successResponse('My listings.', { products }));
  } catch (error) { next(error); }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    await pool.query(`UPDATE products SET views=views+1 WHERE id=?`, [parseInt(id)]);

    const product = await productModel.findById(parseInt(id), req.user?.id || null);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

    const images  = await productModel.getImages(parseInt(id));
    const related = await productModel.getRelated(product.category_id, parseInt(id));

    return res.status(200).json(successResponse('Product fetched.', {
      product: {
        ...product,
        images,
        primary_image: images.find(i => i.is_primary)?.image_url || images[0]?.image_url || null,
      },
      related,
    }));
  } catch (error) { next(error); }
};

const createProduct = async (req, res, next) => {
  try {
    const { listing_type, title, description, category_id, condition_type, price, location } = req.body;

    if (!listing_type || !title || !description || !category_id || !condition_type || !location) {
      return res.status(400).json({ success: false, message: 'All required fields must be filled.' });
    }

    const [result] = await pool.query(
      `INSERT INTO products (seller_id, category_id, listing_type, title, description, condition_type, price, location)
       VALUES (?,?,?,?,?,?,?,?)`,
      [req.user.id, parseInt(category_id), listing_type, sanitizeString(title), description.trim(),
       condition_type, parseFloat(price) || 0, sanitizeString(location)]
    );

    const productId = result.insertId;

    if (req.files && req.files.length > 0) {
      const uploads = req.files.slice(0, 5).map((file, idx) =>
        uploadToCloudinary(file.buffer, { folder: 'campus-exchange/products' }).then(r =>
          pool.query(`INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?,?,?)`,
            [productId, r.secure_url, idx === 0 ? 1 : 0])
        )
      );
      await Promise.all(uploads);
    }

    const [rows] = await pool.query(`SELECT * FROM products WHERE id=? LIMIT 1`, [productId]);
    return res.status(201).json(successResponse('Listing created!', { product: rows[0] }));
  } catch (error) { next(error); }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { listing_type, title, description, category_id, condition_type, price, location } = req.body;

    const [owned] = await pool.query(`SELECT id FROM products WHERE id=? AND seller_id=? LIMIT 1`, [parseInt(id), req.user.id]);
    if (owned.length === 0) return res.status(403).json({ success: false, message: 'Not authorized.' });

    await pool.query(
      `UPDATE products SET listing_type=?, title=?, description=?, category_id=?, condition_type=?, price=?, location=? WHERE id=?`,
      [listing_type, sanitizeString(title), description.trim(), parseInt(category_id), condition_type, parseFloat(price) || 0, sanitizeString(location), parseInt(id)]
    );

    if (req.files && req.files.length > 0) {
      const [cnt] = await pool.query(`SELECT COUNT(*) AS c FROM product_images WHERE product_id=?`, [parseInt(id)]);
      const slots = 5 - (cnt[0]?.c || 0);
      if (slots > 0) {
        await Promise.all(req.files.slice(0, slots).map((file, idx) =>
          uploadToCloudinary(file.buffer, { folder: 'campus-exchange/products' }).then(r =>
            pool.query(`INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?,?,?)`,
              [parseInt(id), r.secure_url, cnt[0].c === 0 && idx === 0 ? 1 : 0])
          )
        ));
      }
    }

    const [rows] = await pool.query(`SELECT * FROM products WHERE id=? LIMIT 1`, [parseInt(id)]);
    return res.status(200).json(successResponse('Listing updated.', { product: rows[0] }));
  } catch (error) { next(error); }
};

const toggleAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_available } = req.body;
    const [owned] = await pool.query(`SELECT id FROM products WHERE id=? AND seller_id=? LIMIT 1`, [parseInt(id), req.user.id]);
    if (owned.length === 0) return res.status(403).json({ success: false, message: 'Not authorized.' });
    await pool.query(`UPDATE products SET is_available=? WHERE id=?`, [is_available ? 1 : 0, parseInt(id)]);
    return res.status(200).json(successResponse('Availability updated.', { is_available: !!is_available }));
  } catch (error) { next(error); }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [owned] = await pool.query(`SELECT id FROM products WHERE id=? AND seller_id=? LIMIT 1`, [parseInt(id), req.user.id]);
    if (owned.length === 0) return res.status(403).json({ success: false, message: 'Not authorized.' });

    const [images] = await pool.query(`SELECT image_url FROM product_images WHERE product_id=?`, [parseInt(id)]);
    await Promise.all(images.map(img => {
      const parts = img.image_url.split('/');
      const file  = parts[parts.length - 1];
      return deleteFromCloudinary(`campus-exchange/products/${file.split('.')[0]}`).catch(() => {});
    }));

    await pool.query(`DELETE FROM products WHERE id=?`, [parseInt(id)]);
    return res.status(200).json(successResponse('Listing deleted.', {}));
  } catch (error) { next(error); }
};

const deleteProductImage = async (req, res, next) => {
  try {
    const { id, imageId } = req.params;
    const [owned] = await pool.query(
      `SELECT p.id FROM products p JOIN product_images pi ON pi.product_id=p.id
       WHERE p.id=? AND p.seller_id=? AND pi.id=? LIMIT 1`,
      [parseInt(id), req.user.id, parseInt(imageId)]
    );
    if (owned.length === 0) return res.status(403).json({ success: false, message: 'Not authorized.' });

    const [imgRows] = await pool.query(`SELECT image_url FROM product_images WHERE id=? LIMIT 1`, [parseInt(imageId)]);
    if (imgRows.length > 0) {
      const parts = imgRows[0].image_url.split('/');
      const file  = parts[parts.length - 1];
      await deleteFromCloudinary(`campus-exchange/products/${file.split('.')[0]}`).catch(() => {});
    }

    await pool.query(`DELETE FROM product_images WHERE id=?`, [parseInt(imageId)]);
    return res.status(200).json(successResponse('Image removed.', {}));
  } catch (error) { next(error); }
};

const setPrimaryImage = async (req, res, next) => {
  try {
    const { id, imageId } = req.params;
    const [owned] = await pool.query(`SELECT id FROM products WHERE id=? AND seller_id=? LIMIT 1`, [parseInt(id), req.user.id]);
    if (owned.length === 0) return res.status(403).json({ success: false, message: 'Not authorized.' });
    await pool.query(`UPDATE product_images SET is_primary=0 WHERE product_id=?`, [parseInt(id)]);
    await pool.query(`UPDATE product_images SET is_primary=1 WHERE id=? AND product_id=?`, [parseInt(imageId), parseInt(id)]);
    return res.status(200).json(successResponse('Primary image updated.', {}));
  } catch (error) { next(error); }
};

module.exports = {
  getCategories, getProducts, getMyListings, getProductById,
  createProduct, updateProduct, toggleAvailability, deleteProduct, deleteProductImage, setPrimaryImage,
};