const express    = require('express');
const router     = express.Router();
const authCtrl   = require('../controllers/authController');
const { protect }     = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');

router.use(authLimiter);
router.post('/register',        authCtrl.register);
router.post('/login',           authCtrl.login);
router.post('/forgot-password', authCtrl.forgotPassword);
router.post('/verify-otp',      authCtrl.verifyOTP);
router.post('/reset-password',  authCtrl.resetPassword);
router.get('/me',               protect, authCtrl.getMe);
router.post('/change-password', protect, authCtrl.changePassword);

module.exports = router;