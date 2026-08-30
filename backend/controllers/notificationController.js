const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');

// @desc  Get my notifications
// @route GET /api/notifications
const myNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ farmer: req.user._id })
    .sort('-createdAt')
    .limit(100);
  const unreadCount = await Notification.countDocuments({ farmer: req.user._id, isRead: false });
  res.json({ success: true, notifications, unreadCount });
});

// @desc  Mark a notification as read
// @route PATCH /api/notifications/:id/read
const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, farmer: req.user._id },
    { isRead: true },
    { new: true }
  );
  res.json({ success: true, notification });
});

// @desc  Mark all as read
// @route PATCH /api/notifications/read-all
const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ farmer: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true });
});

module.exports = { myNotifications, markRead, markAllRead };
