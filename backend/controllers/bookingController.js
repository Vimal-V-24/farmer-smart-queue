const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const QueueToken = require('../models/QueueToken');
const Procurement = require('../models/Procurement');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateTokenNumber } = require('../utils/tokenNumber');
const { recalculateCentreQueue, todayString } = require('../services/queueEngine');
const { createNotification } = require('../services/notificationService');
const { emitQueueUpdated } = require('../services/socket');
const { SOURCE_TYPE, QUEUE_STATUS, NOTIFICATION_TYPE, PROCUREMENT_STAGE } = require('../config/constants');

// @desc  Create an online booking (also generates the online token immediately,
//        which enters CHECKED_IN status only after the farmer actually arrives)
// @route POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const { procurementCentre, crop, quantity, service, slotId } = req.body;
  const farmer = req.user._id;

  const slot = await Slot.findById(slotId);
  if (!slot) throw new ApiError(404, 'Slot not found');
  if (slot.bookedCount >= slot.capacity) {
    throw new ApiError(409, 'This slot is fully booked. Please choose another slot.');
  }

  const bookingId = 'BK' + uuidv4().split('-')[0].toUpperCase();
  const qrPayload = JSON.stringify({ bookingId, farmer: String(farmer) });
  const qrCode = await QRCode.toDataURL(qrPayload);

  const booking = await Booking.create({
    farmer,
    procurementCentre,
    crop,
    quantity,
    service,
    slot: slot._id,
    bookingId,
    qrCode,
  });

  slot.bookedCount += 1;
  await slot.save();

  await createNotification({
    farmer,
    type: NOTIFICATION_TYPE.BOOKING_CONFIRMED,
    title: 'Booking Confirmed',
    message: `Your slot ${slot.startTime}-${slot.endTime} has been booked. Booking ID: ${bookingId}`,
  });

  const populated = await booking.populate([
    { path: 'procurementCentre', select: 'name code' },
    { path: 'crop', select: 'name unit' },
    { path: 'service', select: 'name avgDurationMinutes' },
    { path: 'slot' },
  ]);

  res.status(201).json({ success: true, booking: populated });
});

// @desc  Get my bookings
// @route GET /api/bookings/my
const myBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ farmer: req.user._id })
    .populate('procurementCentre', 'name code')
    .populate('crop', 'name unit')
    .populate('service', 'name avgDurationMinutes')
    .populate('slot')
    .sort('-createdAt');
  res.json({ success: true, bookings });
});

// @desc  Cancel a booking
// @route DELETE /api/bookings/:id
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (String(booking.farmer) !== String(req.user._id)) {
    throw new ApiError(403, 'You cannot cancel a booking that is not yours');
  }
  if (booking.status !== 'CONFIRMED') {
    throw new ApiError(400, `Booking cannot be cancelled from status ${booking.status}`);
  }

  booking.status = 'CANCELLED';
  await booking.save();

  const slot = await Slot.findById(booking.slot);
  if (slot && slot.bookedCount > 0) {
    slot.bookedCount -= 1;
    await slot.save();
  }

  res.json({ success: true, booking });
});

// @desc  Check in for a booking upon arrival at the centre - this is the moment
//        the online token actually enters the unified live queue.
// @route POST /api/bookings/:id/checkin
const checkIn = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('slot');
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (String(booking.farmer) !== String(req.user._id)) {
    throw new ApiError(403, 'You cannot check in for a booking that is not yours');
  }
  if (booking.status !== 'CONFIRMED') {
    throw new ApiError(400, `Cannot check in - booking status is ${booking.status}`);
  }

  const now = new Date();
  booking.status = 'CHECKED_IN';
  booking.checkInTime = now;
  await booking.save();

  const day = todayString();
  const tokenNumber = await generateTokenNumber(booking.procurementCentre, day);

  const slotStart = combineDateAndTime(booking.slot.date, booking.slot.startTime);

  const queueToken = await QueueToken.create({
    tokenNumber,
    farmer: req.user._id,
    sourceType: SOURCE_TYPE.ONLINE,
    booking: booking._id,
    procurementCentre: booking.procurementCentre,
    crop: booking.crop,
    quantity: booking.quantity,
    service: booking.service,
    bookedSlot: booking.slot._id,
    bookedSlotStart: slotStart,
    checkInTime: now,
    joinedAt: now,
    status: QUEUE_STATUS.WAITING,
    day,
  });

  await Procurement.create({
    farmer: req.user._id,
    queueToken: queueToken._id,
    procurementCentre: booking.procurementCentre,
    crop: booking.crop,
    declaredQuantity: booking.quantity,
    stage: PROCUREMENT_STAGE.ARRIVED,
    stageHistory: [
      { stage: PROCUREMENT_STAGE.REGISTERED },
      { stage: PROCUREMENT_STAGE.ARRIVED },
    ],
  });

  await createNotification({
    farmer: req.user._id,
    type: NOTIFICATION_TYPE.CHECKIN_SUCCESS,
    title: 'Checked In',
    message: `You have checked in. Your token is ${tokenNumber}.`,
  });

  const ordered = await recalculateCentreQueue(booking.procurementCentre, day);
  emitQueueUpdated(booking.procurementCentre, { queue: ordered });

  res.json({ success: true, booking, queueToken });
});

function combineDateAndTime(dateStr, timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date(`${dateStr}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d;
}

module.exports = { createBooking, myBookings, cancelBooking, checkIn };
