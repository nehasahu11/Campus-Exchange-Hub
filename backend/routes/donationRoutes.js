const express       = require('express');
const router        = express.Router();
const donationCtrl  = require('../controllers/donationController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

// ── Public Routes ──────────────────────────────────────────

// GET /api/donations              — browse available donations
router.get('/', optionalAuth, donationCtrl.getAvailableDonations);

// GET /api/donations/top-donors   — community leaderboard
router.get('/top-donors', donationCtrl.getTopDonors);

// ── Protected Routes ───────────────────────────────────────

// GET  /api/donations/given       — items I've donated
router.get('/given',    protect, donationCtrl.getGivenDonations);

// GET  /api/donations/received    — items I've claimed
router.get('/received', protect, donationCtrl.getReceivedDonations);

// GET  /api/donations/stats       — my donation stats
router.get('/stats',    protect, donationCtrl.getDonationStats);

// GET  /api/donations/check/:productId — claim status for a product
router.get('/check/:productId', protect, donationCtrl.checkClaimStatus);

// POST /api/donations/claim       — claim a donation
router.post('/claim',   protect, donationCtrl.claimDonation);

module.exports = router;