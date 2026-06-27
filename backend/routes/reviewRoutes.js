const express                     = require('express');
const router                      = express.Router();
const reviewCtrl                  = require('../controllers/reviewController');
const { protect, optionalAuth }   = require('../middleware/authMiddleware');

// ── Public Routes (with optional auth) ────────────────────

// GET /api/reviews/seller/:sellerId — MUST be before /:productId
router.get('/seller/:sellerId', reviewCtrl.getSellerReviews);

// GET /api/reviews/my — MUST be before /:productId
router.get('/my', protect, reviewCtrl.getMyReviews);

// GET /api/reviews/check/:productId — MUST be before /:productId
router.get('/check/:productId', protect, reviewCtrl.checkReviewStatus);

// GET /api/reviews/:productId — optional auth for can_review flag
router.get('/:productId', optionalAuth, reviewCtrl.getProductReviews);

// ── Protected Routes ───────────────────────────────────────

// POST /api/reviews
router.post('/', protect, reviewCtrl.submitReview);

// PUT /api/reviews/:id
router.put('/:id', protect, reviewCtrl.updateReview);

// DELETE /api/reviews/:id
router.delete('/:id', protect, reviewCtrl.deleteReview);

module.exports = router;