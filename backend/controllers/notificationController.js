const notificationModel = require('../models/notificationModel');
const { successResponse } = require('../utils/helpers');

const getNotifications = async (req, res, next) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await notificationModel.findByUser(req.user.id, unreadOnly);
    const unreadCount   = await notificationModel.countUnread(req.user.id);
    return res.status(200).json(successResponse('Notifications.', { notifications, unreadCount }));
  } catch (error) { next(error); }
};

const markOneRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    await notificationModel.markRead(parseInt(id), req.user.id);
    const unreadCount = await notificationModel.countUnread(req.user.id);
    return res.status(200).json(successResponse('Marked read.', { unreadCount }));
  } catch (error) { next(error); }
};

const markAllRead = async (req, res, next) => {
  try {
    const count = await notificationModel.markAllRead(req.user.id);
    return res.status(200).json(successResponse(`${count} notifications marked as read.`, { marked: count, unreadCount: 0 }));
  } catch (error) { next(error); }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await notificationModel.countUnread(req.user.id);
    return res.status(200).json(successResponse('Unread count.', { unreadCount }));
  } catch (error) { next(error); }
};

const deleteOldNotifications = async (req, res, next) => {
  try {
    const deleted = await notificationModel.deleteOld(req.user.id);
    return res.status(200).json(successResponse(`${deleted} old notifications deleted.`, { deleted }));
  } catch (error) { next(error); }
};

module.exports = { getNotifications, markOneRead, markAllRead, getUnreadCount, deleteOldNotifications };