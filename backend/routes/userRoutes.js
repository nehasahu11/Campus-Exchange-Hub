const express      = require('express');
const router       = express.Router();
const userCtrl     = require('../controllers/userController');
const { protect }  = require('../middleware/authMiddleware');
const { uploadAvatar } = require('../middleware/uploadMiddleware');

router.get('/profile',      protect, userCtrl.getProfile);
router.put('/profile',      protect, userCtrl.updateProfile);
router.post('/avatar',      protect, uploadAvatar, userCtrl.updateAvatar);
router.delete('/avatar',    protect, userCtrl.removeAvatar);
router.delete('/account',   protect, userCtrl.deleteAccount);
router.get('/wishlist-ids', protect, userCtrl.getWishlistIds);
router.get('/:id/public',           userCtrl.getPublicProfile);

module.exports = router;