const express       = require('express');
const router        = express.Router();
const donationCtrl  = require('../controllers/donationController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.get('/',              optionalAuth, donationCtrl.getAvailableDonations);
router.get('/top-donors',                 donationCtrl.getTopDonors);
router.get('/given',         protect,     donationCtrl.getGivenDonations);
router.get('/received',      protect,     donationCtrl.getReceivedDonations);
router.get('/stats',         protect,     donationCtrl.getDonationStats);
router.get('/check/:productId', protect,  donationCtrl.checkClaimStatus);
router.post('/claim',        protect,     donationCtrl.claimDonation);

module.exports = router;