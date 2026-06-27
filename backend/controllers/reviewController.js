const reviewModel       = require('../models/reviewModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { successResponse } = require('../utils/helpers');
const { validateRequiredFields, isValidRating } = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   Helper — silent notification
───────────────────────────────────────────────────────── */
const notify = async (userId, type, title, message, link = null) => {
  try {
    await notificationModel.createNotification({ userId, type, title, message, link });
  } catch (err) {
    console.error('Review notification failed:', err.message);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reviews/:productId
   Public — fetch all reviews for a product with rating summary
───────────────────────────────────────────────────────── */
const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!productId || isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const [reviews, summary] = await Promise.all([
      reviewModel.findByProduct(parseInt(productId)),
      reviewModel.getProductRatingSummary(parseInt(productId)),
    ]);

    // If user is logged in, check if they already reviewed this product
    let userReview = null;
    if (req.user) {
      userReview = await reviewModel.findExistingReview(req.user.id, parseInt(productId));
    }

    // Check if logged-in user is eligible to review
    let canReview = false;
    if (req.user) {
      const alreadyReviewed = !!userReview;
      if (!alreadyReviewed) {
        canReview = await reviewModel.isEligibleToReview(req.user.id, parseInt(productId));
      }
    }

    return res.status(200).json(
      successResponse('Reviews fetched.', {
        reviews,
        summary,
        user_review: userReview,
        can_review:  canReview,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reviews/seller/:sellerId
   Public — fetch all reviews about a seller with summary
───────────────────────────────────────────────────────── */
const getSellerReviews = async (req, res, next) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId || isNaN(sellerId)) {
      return res.status(400).json({ success: false, message: 'Invalid seller ID.' });
    }

    const [reviews, summary] = await Promise.all([
      reviewModel.findBySeller(parseInt(sellerId)),
      reviewModel.getSellerRatingSummary(parseInt(sellerId)),
    ]);

    return res.status(200).json(
      successResponse('Seller reviews fetched.', { reviews, summary })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reviews/my
   Protected — reviews written by the logged-in user
───────────────────────────────────────────────────────── */
const getMyReviews = async (req, res, next) => {
  try {
    const reviews = await reviewModel.findByReviewer(req.user.id);
    return res.status(200).json(
      successResponse('Your reviews fetched.', { reviews })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/reviews
   Protected — submit a new review

   Body:
     product_id  {number}
     rating      {number} 1–5
     comment     {string} optional
───────────────────────────────────────────────────────── */
const submitReview = async (req, res, next) => {
  try {
    const { product_id, rating, comment } = req.body;

    // ── Required field validation ──
    const missing = validateRequiredFields(req.body, ['product_id', 'rating']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    const productId = parseInt(product_id);

    if (!isValidRating(rating)) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a whole number between 1 and 5.',
      });
    }

    if (comment && comment.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Review comment must not exceed 1000 characters.',
      });
    }

    // ── Fetch product ──
    const [productRows] = await pool.query(
      `SELECT id, title, seller_id FROM products WHERE id = ? LIMIT 1`,
      [productId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const product = productRows[0];

    // ── Prevent self-review ──
    if (product.seller_id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot review your own listing.',
      });
    }

    // ── Check eligibility — must have a completed reservation ──
    const eligible = await reviewModel.isEligibleToReview(req.user.id, productId);
    if (!eligible) {
      return res.status(403).json({
        success: false,
        message: 'You can only review items you have successfully received via a completed reservation.',
      });
    }

    // ── Check for duplicate review ──
    const existing = await reviewModel.findExistingReview(req.user.id, productId);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a review for this item.',
      });
    }

    // ── Create review ──
    const reviewId = await reviewModel.createReview({
      product_id: productId,
      reviewer_id: req.user.id,
      seller_id:  product.seller_id,
      rating:     parseInt(rating),
      comment:    comment ? comment.trim() : null,
    });

    const review = await reviewModel.findById(reviewId);

    // ── Notify the seller ──
    const stars = '★'.repeat(parseInt(rating)) + '☆'.repeat(5 - parseInt(rating));
    await notify(
      product.seller_id,
      'review',
      'New Review Received',
      `${req.user.name} left you a ${stars} review on "${product.title}".`,
      `/pages/product-detail.html?id=${productId}`
    );

    // ── Fetch updated summary ──
    const summary = await reviewModel.getProductRatingSummary(productId);

    return res.status(201).json(
      successResponse('Review submitted successfully!', { review, summary })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PUT /api/reviews/:id
   Protected — update an existing review (reviewer only)
───────────────────────────────────────────────────────── */
const updateReview = async (req, res, next) => {
  try {
    const { id }            = req.params;
    const { rating, comment } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
    }

    const existing = await reviewModel.findById(parseInt(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (existing.reviewer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own reviews.',
      });
    }

    if (rating !== undefined && !isValidRating(rating)) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a whole number between 1 and 5.',
      });
    }

    if (comment && comment.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Review comment must not exceed 1000 characters.',
      });
    }

    await reviewModel.updateReview(parseInt(id), req.user.id, {
      rating:  rating  !== undefined ? parseInt(rating) : null,
      comment: comment !== undefined ? comment.trim()   : undefined,
    });

    const updated = await reviewModel.findById(parseInt(id));
    const summary = await reviewModel.getProductRatingSummary(existing.product_id);

    return res.status(200).json(
      successResponse('Review updated.', { review: updated, summary })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/reviews/:id
   Protected — delete a review (reviewer only)
───────────────────────────────────────────────────────── */
const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review ID.' });
    }

    const existing = await reviewModel.findById(parseInt(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (existing.reviewer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own reviews.',
      });
    }

    await reviewModel.deleteReview(parseInt(id), req.user.id);

    const summary = await reviewModel.getProductRatingSummary(existing.product_id);

    return res.status(200).json(
      successResponse('Review deleted.', { summary })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reviews/check/:productId
   Protected — check if user can review + if already reviewed
───────────────────────────────────────────────────────── */
const checkReviewStatus = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!productId || isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const [existing, eligible] = await Promise.all([
      reviewModel.findExistingReview(req.user.id, parseInt(productId)),
      reviewModel.isEligibleToReview(req.user.id, parseInt(productId)),
    ]);

    return res.status(200).json(
      successResponse('Review status checked.', {
        has_reviewed: !!existing,
        can_review:   eligible && !existing,
        user_review:  existing || null,
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProductReviews,
  getSellerReviews,
  getMyReviews,
  submitReview,
  updateReview,
  deleteReview,
  checkReviewStatus,
};