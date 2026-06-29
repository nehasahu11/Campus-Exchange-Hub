const wishlistModel = require('../models/wishlistModel');
const { pool }      = require('../config/db');
const { successResponse } = require('../utils/helpers');

const getWishlist = async (req, res, next) => {
  try {
    const items = await wishlistModel.getWishlistByUser(req.user.id);
    return res.status(200).json(successResponse('Wishlist fetched.', { items, count: items.length }));
  } catch (error) { next(error); }
};

const addToWishlist = async (req, res, next) => {
  try {
    const { product_id } = req.body;
    if (!product_id || isNaN(parseInt(product_id))) {
      return res.status(400).json({ success: false, message: 'Valid product_id is required.' });
    }

    const productId = parseInt(product_id);
    const [pRows]   = await pool.query(`SELECT seller_id, is_available FROM products WHERE id=? LIMIT 1`, [productId]);
    if (pRows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    if (pRows[0].seller_id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot wishlist your own listing.' });

    const already = await wishlistModel.isWishlisted(req.user.id, productId);
    if (already)  return res.status(409).json({ success: false, message: 'Already in wishlist.' });

    await wishlistModel.addToWishlist(req.user.id, productId);
    const count = await wishlistModel.getWishlistCount(req.user.id);
    return res.status(201).json(successResponse('Added to wishlist.', { product_id: productId, wishlist_count: count }));
  } catch (error) { next(error); }
};

const removeFromWishlist = async (req, res, next) => {
  try {
    const productId = parseInt(req.params.productId);
    if (isNaN(productId)) return res.status(400).json({ success: false, message: 'Invalid product ID.' });

    await wishlistModel.removeFromWishlist(req.user.id, productId);
    const count = await wishlistModel.getWishlistCount(req.user.id);
    return res.status(200).json(successResponse('Removed from wishlist.', { product_id: productId, wishlist_count: count }));
  } catch (error) { next(error); }
};

const getWishlistCount = async (req, res, next) => {
  try {
    const count = await wishlistModel.getWishlistCount(req.user.id);
    return res.status(200).json(successResponse('Wishlist count.', { count }));
  } catch (error) { next(error); }
};

const getWishlistIds = async (req, res, next) => {
  try {
    const ids = await wishlistModel.getWishlistedProductIds(req.user.id);
    return res.status(200).json(successResponse('Wishlist IDs.', { ids }));
  } catch (error) { next(error); }
};

const clearWishlist = async (req, res, next) => {
  try {
    const deleted = await wishlistModel.clearWishlist(req.user.id);
    return res.status(200).json(successResponse(`${deleted} items removed.`, { deleted_count: deleted }));
  } catch (error) { next(error); }
};

const toggleWishlist = async (req, res, next) => {
  try {
    const { product_id } = req.body;
    if (!product_id || isNaN(parseInt(product_id))) {
      return res.status(400).json({ success: false, message: 'Valid product_id is required.' });
    }
    const productId = parseInt(product_id);
    const already   = await wishlistModel.isWishlisted(req.user.id, productId);
    let action;

    if (already) {
      await wishlistModel.removeFromWishlist(req.user.id, productId);
      action = 'removed';
    } else {
      const [rows] = await pool.query(`SELECT seller_id FROM products WHERE id=? LIMIT 1`, [productId]);
      if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
      if (rows[0].seller_id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot wishlist own listing.' });
      await wishlistModel.addToWishlist(req.user.id, productId);
      action = 'added';
    }

    const count = await wishlistModel.getWishlistCount(req.user.id);
    return res.status(200).json(successResponse(
      action === 'added' ? 'Added to wishlist.' : 'Removed from wishlist.',
      { action, product_id: productId, is_wishlisted: action === 'added', wishlist_count: count }
    ));
  } catch (error) { next(error); }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist, getWishlistCount, getWishlistIds, clearWishlist, toggleWishlist };