const express     = require('express');
const router      = express.Router();
const notifCtrl   = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/',           protect, notifCtrl.getNotifications);
router.get('/count',      protect, notifCtrl.getUnreadCount);
router.patch('/read-all', protect, notifCtrl.markAllRead);
router.patch('/:id/read', protect, notifCtrl.markOneRead);
router.delete('/old',     protect, notifCtrl.deleteOldNotifications);

module.exports = router;