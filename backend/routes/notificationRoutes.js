const express      = require('express');
const router       = express.Router();
const notifCtrl    = require('../controllers/notificationController');
const { protect }  = require('../middleware/authMiddleware');

// All notification routes require authentication

// GET    /api/notifications           — get all (or unread=true for count)
router.get('/',              protect, notifCtrl.getNotifications);

// GET    /api/notifications/count     — unread count only
router.get('/count',         protect, notifCtrl.getUnreadCount);

// PATCH  /api/notifications/read-all  — mark all read
router.patch('/read-all',    protect, notifCtrl.markAllRead);

// PATCH  /api/notifications/:id/read  — mark one read
router.patch('/:id/read',    protect, notifCtrl.markOneRead);

// DELETE /api/notifications/old       — clean up old notifications
router.delete('/old',        protect, notifCtrl.deleteOldNotifications);

module.exports = router;