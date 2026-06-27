const wishlistModel = require('../models/wishlistModel');
const { successResponse, createError } = require('../utils/helpers');

/* ─────────────────────────────────────────────────────────
   GET /api/wishlist
   Protected — returns all wishlist items for the logged-in user
───────────────────────────────────────────────────────── */
const getWishlist = async (req, res, next) => {
  try {
    const items = await wishlistModel.getWishlistByUser(req.user.id);
    const count = items.length;

    return res.status(200).json(
      successResponse('Wishlist fetched successfully.', { items, count })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/wishlist
   Protected — add a product to the wishlist
   Body: { product_id: number }
───────────────────────────────────────────────────────── */
const addToWishlist = async (req, res, next) => {
  try {
    const { product_id } = req.body;

    if (!product_id || isNaN(parseInt(product_id))) {
      return res.status(400).json({
        success: false,
        message: 'A valid product_id is required.',
      });
    }

    const productId = parseInt(product_id);

    // Prevent users from wishlisting their own listings
    const { pool } = require('../config/db');
    const [productRows] = await pool.query(
      `SELECT seller_id FROM products WHERE id = ? AND is_available = 1 LIMIT 1`,
      [productId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or is no longer available.',
      });
    }

    if (productRows[0].seller_id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot add your own listing to your wishlist.',
      });
    }

    // Check if already wishlisted
    const alreadySaved = await wishlistModel.isWishlisted(req.user.id, productId);
    if (alreadySaved) {
      return res.status(409).json({
        success: false,
        message: 'This item is already in your wishlist.',
      });
    }

    await wishlistModel.addToWishlist(req.user.id, productId);

    const count = await wishlistModel.getWishlistCount(req.user.id);

    return res.status(201).json(
      successResponse('Item added to wishlist.', {
        product_id: productId,
        wishlist_count: count,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/wishlist/:productId
   Protected — remove a product from the wishlist
───────────────────────────────────────────────────────── */
const removeFromWishlist = async (req, res, next) => {
  try {
    const productId = parseInt(req.params.productId);

    if (!productId || isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      });
    }

    const removed = await wishlistModel.removeFromWishlist(req.user.id, productId);

    if (!removed) {
      return res.status(404).json({
        success: false,
        message: 'This item was not found in your wishlist.',
      });
    }

    const count = await wishlistModel.getWishlistCount(req.user.id);

    return res.status(200).json(
      successResponse('Item removed from wishlist.', {
        product_id:     productId,
        wishlist_count: count,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/wishlist/count
   Protected — returns just the count of wishlist items
   Used to update the navbar heart badge
───────────────────────────────────────────────────────── */
const getWishlistCount = async (req, res, next) => {
  try {
    const count = await wishlistModel.getWishlistCount(req.user.id);
    return res.status(200).json(
      successResponse('Wishlist count fetched.', { count })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/wishlist/ids
   Protected — returns array of product_ids in the wishlist
   Used to pre-mark heart icons on product browse grids
───────────────────────────────────────────────────────── */
const getWishlistIds = async (req, res, next) => {
  try {
    const ids = await wishlistModel.getWishlistedProductIds(req.user.id);
    return res.status(200).json(
      successResponse('Wishlist IDs fetched.', { ids })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/wishlist
   Protected — clears the entire wishlist
───────────────────────────────────────────────────────── */
const clearWishlist = async (req, res, next) => {
  try {
    const deleted = await wishlistModel.clearWishlist(req.user.id);
    return res.status(200).json(
      successResponse(`Wishlist cleared. ${deleted} item${deleted !== 1 ? 's' : ''} removed.`, {
        deleted_count: deleted,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/wishlist/toggle
   Protected — add if not present, remove if present
   Convenient single endpoint for the heart button
   Body: { product_id: number }
───────────────────────────────────────────────────────── */
const toggleWishlist = async (req, res, next) => {
  try {
    const { product_id } = req.body;

    if (!product_id || isNaN(parseInt(product_id))) {
      return res.status(400).json({
        success: false,
        message: 'A valid product_id is required.',
      });
    }

    const productId = parseInt(product_id);
    const already   = await wishlistModel.isWishlisted(req.user.id, productId);

    let action;
    if (already) {
      await wishlistModel.removeFromWishlist(req.user.id, productId);
      action = 'removed';
    } else {
      // Check product exists
      const { pool } = require('../config/db');
      const [rows]   = await pool.query(
        `SELECT seller_id FROM products WHERE id = ? LIMIT 1`,
        [productId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      if (rows[0].seller_id === req.user.id) {
        return res.status(400).json({ success: false, message: 'You cannot wishlist your own listing.' });
      }
      await wishlistModel.addToWishlist(req.user.id, productId);
      action = 'added';
    }

    const count = await wishlistModel.getWishlistCount(req.user.id);

    return res.status(200).json(
      successResponse(
        action === 'added' ? 'Added to wishlist.' : 'Removed from wishlist.',
        {
          action,
          product_id:     productId,
          is_wishlisted:  action === 'added',
          wishlist_count: count,
        }
      )
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  getWishlistCount,
  getWishlistIds,
  clearWishlist,
  toggleWishlist,
};