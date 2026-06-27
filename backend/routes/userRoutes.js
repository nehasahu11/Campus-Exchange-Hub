const express    = require('express');
const router     = express.Router();
const userCtrl   = require('../controllers/userController');
const { protect }             = require('../middleware/authMiddleware');
const { uploadAvatar }        = require('../middleware/uploadMiddleware');

// ── Public Routes ──────────────────────────────────────────

// GET /api/users/:id/public — view another user's public profile
router.get('/:id/public', userCtrl.getPublicProfile);

// ── Protected Routes ───────────────────────────────────────

// GET    /api/users/profile       — get own full profile
router.get('/profile',       protect, userCtrl.getProfile);

// PUT    /api/users/profile       — update name, college, phone, bio
router.put('/profile',       protect, userCtrl.updateProfile);

// POST   /api/users/avatar        — upload/replace avatar
router.post('/avatar',       protect, uploadAvatar, userCtrl.updateAvatar);

// DELETE /api/users/avatar        — remove avatar
router.delete('/avatar',     protect, userCtrl.removeAvatar);

// DELETE /api/users/account       — soft-delete account
router.delete('/account',    protect, userCtrl.deleteAccount);

// GET    /api/users/wishlist-ids  — get product IDs in wishlist
router.get('/wishlist-ids',  protect, userCtrl.getWishlistIds);

module.exports = router;