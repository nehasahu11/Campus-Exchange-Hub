const express     = require('express');
const router      = express.Router();
const reportCtrl  = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

router.post('/',  protect, reportCtrl.submitReport);
router.get('/my', protect, reportCtrl.getMyReports);

module.exports = router;