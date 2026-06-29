const express    = require('express');
const router     = express.Router();
const reviewCtrl = require('../controllers/reviewController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.get('/seller/:sellerId',   reviewCtrl.getSellerReviews);
router.get('/my',      protect,   reviewCtrl.getMyReviews);
router.get('/check/:productId', protect, reviewCtrl.checkReviewStatus);
router.get('/:productId', optionalAuth, reviewCtrl.getProductReviews);
router.post('/',       protect,   reviewCtrl.submitReview);
router.put('/:id',     protect,   reviewCtrl.updateReview);
router.delete('/:id',  protect,   reviewCtrl.deleteReview);

module.exports = router;