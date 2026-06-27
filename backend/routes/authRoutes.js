const express    = require('express');
const router     = express.Router();
const authCtrl   = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// ── Public Routes ──────────────────────────────────────────
// POST /api/auth/register
router.post('/register', authCtrl.register);

// POST /api/auth/login
router.post('/login', authCtrl.login);

// POST /api/auth/forgot-password
router.post('/forgot-password', authCtrl.forgotPassword);

// POST /api/auth/verify-otp
router.post('/verify-otp', authCtrl.verifyOTP);

// POST /api/auth/reset-password
router.post('/reset-password', authCtrl.resetPassword);

// ── Protected Routes ───────────────────────────────────────
// GET /api/auth/me
router.get('/me', protect, authCtrl.getMe);

// POST /api/auth/change-password
router.post('/change-password', protect, authCtrl.changePassword);

module.exports = router;