const express      = require('express');
const router       = express.Router();
const wishlistCtrl = require('../controllers/wishlistController');
const { protect }   = require('../middleware/authMiddleware');

// All wishlist routes are protected — require JWT

// GET    /api/wishlist          — get all wishlist items with product details
router.get('/',             protect, wishlistCtrl.getWishlist);

// GET    /api/wishlist/count    — get item count (for badge)
router.get('/count',        protect, wishlistCtrl.getWishlistCount);

// GET    /api/wishlist/ids      — get array of product_ids
router.get('/ids',          protect, wishlistCtrl.getWishlistIds);

// POST   /api/wishlist          — add a product to wishlist
router.post('/',            protect, wishlistCtrl.addToWishlist);

// POST   /api/wishlist/toggle   — toggle wishlist state (add/remove)
router.post('/toggle',      protect, wishlistCtrl.toggleWishlist);

// DELETE /api/wishlist/:productId — remove one item
router.delete('/:productId', protect, wishlistCtrl.removeFromWishlist);

// DELETE /api/wishlist           — clear entire wishlist
router.delete('/',          protect, wishlistCtrl.clearWishlist);

module.exports = router;