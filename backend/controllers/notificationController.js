const notificationModel = require('../models/notificationModel');
const { successResponse } = require('../utils/helpers');

/* ─────────────────────────────────────────────────────────
   GET /api/notifications
   Protected — all notifications for the logged-in user
   Query params:
     unread=true  — return only unread (for badge count)
───────────────────────────────────────────────────────── */
const getNotifications = async (req, res, next) => {
  try {
    const unreadOnly = req.query.unread === 'true';

    const notifications = await notificationModel.findByUser(
      req.user.id,
      unreadOnly
    );

    const unreadCount = await notificationModel.countUnread(req.user.id);

    return res.status(200).json(
      successResponse('Notifications fetched.', {
        notifications,
        unreadCount,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/notifications/:id/read
   Protected — mark a single notification as read
───────────────────────────────────────────────────────── */
const markOneRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const marked = await notificationModel.markRead(parseInt(id), req.user.id);

    if (!marked) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found or already read.',
      });
    }

    const unreadCount = await notificationModel.countUnread(req.user.id);

    return res.status(200).json(
      successResponse('Notification marked as read.', { unreadCount })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/notifications/read-all
   Protected — mark all notifications as read
───────────────────────────────────────────────────────── */
const markAllRead = async (req, res, next) => {
  try {
    const count = await notificationModel.markAllRead(req.user.id);

    return res.status(200).json(
      successResponse(`${count} notification${count !== 1 ? 's' : ''} marked as read.`, {
        marked:       count,
        unreadCount:  0,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/notifications/count
   Protected — just the unread count (for navbar badge polling)
───────────────────────────────────────────────────────── */
const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await notificationModel.countUnread(req.user.id);
    return res.status(200).json(
      successResponse('Unread count fetched.', { unreadCount })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/notifications/old
   Protected — delete notifications older than 30 days
───────────────────────────────────────────────────────── */
const deleteOldNotifications = async (req, res, next) => {
  try {
    const deleted = await notificationModel.deleteOld(req.user.id);
    return res.status(200).json(
      successResponse(`${deleted} old notification${deleted !== 1 ? 's' : ''} removed.`, {
        deleted,
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markOneRead,
  markAllRead,
  getUnreadCount,
  deleteOldNotifications,
};