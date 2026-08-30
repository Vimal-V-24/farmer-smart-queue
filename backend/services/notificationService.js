/**
 * Notification service.
 * Currently persists in-app notifications only. Structured so that an SMS
 * provider (Twilio, MSG91, etc.) can be plugged into `dispatchExternal`
 * later without touching call sites.
 */
const Notification = require('../models/Notification');

async function createNotification({ farmer, type, title, message, meta, io }) {
  const notification = await Notification.create({ farmer, type, title, message, meta });

  if (io) {
    io.to(`farmer:${farmer}`).emit('notificationReceived', notification);
  }

  // Placeholder for future SMS/WhatsApp integration.
  await dispatchExternal(notification);

  return notification;
}

// eslint-disable-next-line no-unused-vars
async function dispatchExternal(notification) {
  // Intentionally a no-op today. Wire an SMS provider SDK call here.
  return null;
}

module.exports = { createNotification };
