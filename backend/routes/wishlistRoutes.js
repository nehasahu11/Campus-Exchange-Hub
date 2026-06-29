const express      = require('express');
const router       = express.Router();
const wishlistCtrl = require('../controllers/wishlistController');
const { protect }  = require('../middleware/authMiddleware');

router.get('/',              protect, wishlistCtrl.getWishlist);
router.get('/count',         protect, wishlistCtrl.getWishlistCount);
router.get('/ids',           protect, wishlistCtrl.getWishlistIds);
router.post('/',             protect, wishlistCtrl.addToWishlist);
router.post('/toggle',       protect, wishlistCtrl.toggleWishlist);
router.delete('/:productId', protect, wishlistCtrl.removeFromWishlist);
router.delete('/',           protect, wishlistCtrl.clearWishlist);

module.exports = router;