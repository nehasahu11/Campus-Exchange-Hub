const express       = require('express');
const router        = express.Router();
const dashboardCtrl = require('../controllers/dashboardController');
const { protect }   = require('../middleware/authMiddleware');

router.get('/',            protect, dashboardCtrl.getDashboard);
router.get('/quick-stats', protect, dashboardCtrl.getQuickStats);

module.exports = router;