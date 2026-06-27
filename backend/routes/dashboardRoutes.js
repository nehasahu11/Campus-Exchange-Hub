const express       = require('express');
const router        = express.Router();
const dashboardCtrl = require('../controllers/dashboardController');
const { protect }   = require('../middleware/authMiddleware');

// All dashboard routes require authentication

// GET /api/dashboard              — full dashboard data
router.get('/',            protect, dashboardCtrl.getDashboard);

// GET /api/dashboard/quick-stats  — lightweight badge refresh
router.get('/quick-stats', protect, dashboardCtrl.getQuickStats);

module.exports = router;