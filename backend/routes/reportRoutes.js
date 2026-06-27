const express     = require('express');
const router      = express.Router();
const reportCtrl  = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/reports        — submit a report (protected)
router.post('/',    protect, reportCtrl.submitReport);

// GET  /api/reports/my     — view my submitted reports (protected)
router.get('/my',   protect, reportCtrl.getMyReports);

module.exports = router;