const reviewModel       = require('../models/reviewModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { successResponse } = require('../utils/helpers');
const { isValidRating, validateRequiredFields } = require('../utils/validators');

const notify = async (userId, type, title, message, link = null) => {
  try { await notificationModel.createNotification({ userId, type, title, message, link }); } catch {}
};

const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!productId || isNaN(productId)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const [reviews, summary] = await Promise.all([
      reviewModel.findByProduct(parseInt(productId)),
      reviewModel.getRatingSummary('product_id', parseInt(productId)),
    ]);

    let userReview = null;
    let canReview  = false;
    if (req.user) {
      userReview = await reviewModel.findExistingReview(req.user.id, parseInt(productId));
      if (!userReview) canReview = await reviewModel.isEligibleToReview(req.user.id, parseInt(productId));
    }

    return res.status(200).json(successResponse('Reviews.', { reviews, summary, user_review: userReview, can_review: canReview }));
  } catch (error) { next(error); }
};

const getSellerReviews = async (req, res, next) => {
  try {
    const { sellerId } = req.params;
    if (!sellerId || isNaN(sellerId)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    const [reviews, summary] = await Promise.all([
      reviewModel.findBySeller(parseInt(sellerId)),
      reviewModel.getRatingSummary('seller_id', parseInt(sellerId)),
    ]);
    return res.status(200).json(successResponse('Seller reviews.', { reviews, summary }));
  } catch (error) { next(error); }
};

const getMyReviews = async (req, res, next) => {
  try {
    const reviews = await reviewModel.findByReviewer(req.user.id);
    return res.status(200).json(successResponse('My reviews.', { reviews }));
  } catch (error) { next(error); }
};

const submitReview = async (req, res, next) => {
  try {
    const { product_id, rating, comment } = req.body;
    const missing = validateRequiredFields(req.body, ['product_id', 'rating']);
    if (missing) return res.status(400).json({ success: false, message: missing });

    const productId = parseInt(product_id);
    if (!isValidRating(rating)) return res.status(400).json({ success: false, message: 'Rating must be 1–5.' });

    const [pRows] = await pool.query(`SELECT id, title, seller_id FROM products WHERE id=? LIMIT 1`, [productId]);
    if (pRows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    if (pRows[0].seller_id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot review your own listing.' });

    const eligible = await reviewModel.isEligibleToReview(req.user.id, productId);
    if (!eligible) return res.status(403).json({ success: false, message: 'You can only review items received via a completed reservation.' });

    const existing = await reviewModel.findExistingReview(req.user.id, productId);
    if (existing) return res.status(409).json({ success: false, message: 'You have already reviewed this item.' });

    const reviewId = await reviewModel.createReview({
      product_id: productId, reviewer_id: req.user.id, seller_id: pRows[0].seller_id,
      rating: parseInt(rating), comment: comment ? comment.trim() : null,
    });

    const review   = await reviewModel.findById(reviewId);
    const summary  = await reviewModel.getRatingSummary('product_id', productId);
    const stars    = '★'.repeat(parseInt(rating)) + '☆'.repeat(5 - parseInt(rating));
    await notify(pRows[0].seller_id, 'review', 'New Review Received',
      `${req.user.name} left you a ${stars} review on "${pRows[0].title}".`,
      `/pages/product-detail.html?id=${productId}`);

    return res.status(201).json(successResponse('Review submitted!', { review, summary }));
  } catch (error) { next(error); }
};

const updateReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const existing = await reviewModel.findById(parseInt(id));
    if (!existing) return res.status(404).json({ success: false, message: 'Review not found.' });
    if (existing.reviewer_id !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized.' });
    if (rating !== undefined && !isValidRating(rating)) return res.status(400).json({ success: false, message: 'Invalid rating.' });

    await reviewModel.updateReview(parseInt(id), req.user.id, {
      rating: rating ? parseInt(rating) : null, comment: comment !== undefined ? comment.trim() : undefined,
    });

    const updated = await reviewModel.findById(parseInt(id));
    const summary = await reviewModel.getRatingSummary('product_id', existing.product_id);
    return res.status(200).json(successResponse('Review updated.', { review: updated, summary }));
  } catch (error) { next(error); }
};

const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const existing = await reviewModel.findById(parseInt(id));
    if (!existing) return res.status(404).json({ success: false, message: 'Review not found.' });
    if (existing.reviewer_id !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized.' });

    await reviewModel.deleteReview(parseInt(id), req.user.id);
    const summary = await reviewModel.getRatingSummary('product_id', existing.product_id);
    return res.status(200).json(successResponse('Review deleted.', { summary }));
  } catch (error) { next(error); }
};

const checkReviewStatus = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!productId || isNaN(productId)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    const [existing, eligible] = await Promise.all([
      reviewModel.findExistingReview(req.user.id, parseInt(productId)),
      reviewModel.isEligibleToReview(req.user.id, parseInt(productId)),
    ]);
    return res.status(200).json(successResponse('Review status.', {
      has_reviewed: !!existing, can_review: eligible && !existing, user_review: existing || null,
    }));
  } catch (error) { next(error); }
};

module.exports = { getProductReviews, getSellerReviews, getMyReviews, submitReview, updateReview, deleteReview, checkReviewStatus };