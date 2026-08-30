const { v4: uuidv4 } = require('uuid');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { emitPaymentUpdated } = require('../services/socket');
const { createNotification } = require('../services/notificationService');
const { PAYMENT_STATUS, NOTIFICATION_TYPE } = require('../config/constants');

// @desc  Get payments for a farmer (self, or staff/admin looking up any farmer)
// @route GET /api/payments/:farmerId
const getFarmerPayments = asyncHandler(async (req, res) => {
  const { farmerId } = req.params;
  if (req.user.role === 'FARMER' && String(req.user._id) !== String(farmerId)) {
    throw new ApiError(403, 'You may only view your own payments');
  }
  const payments = await Payment.find({ farmer: farmerId })
    .populate('crop', 'name unit')
    .populate({ path: 'procurement', select: 'stage declaredQuantity verifiedQuantity' })
    .sort('-createdAt');
  res.json({ success: true, payments });
});

// @desc  Update a payment's status (staff/admin)
// @route PATCH /api/payments/:id
const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { paymentStatus } = req.body;
  if (!Object.values(PAYMENT_STATUS).includes(paymentStatus)) {
    throw new ApiError(400, `Invalid payment status: ${paymentStatus}`);
  }

  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found');

  payment.paymentStatus = paymentStatus;
  if (paymentStatus === PAYMENT_STATUS.PAID) {
    payment.paidAt = new Date();
    payment.transactionReference = payment.transactionReference || 'TXN' + uuidv4().split('-')[0].toUpperCase();
  }
  await payment.save();

  await createNotification({
    farmer: payment.farmer,
    type:
      paymentStatus === PAYMENT_STATUS.PAID
        ? NOTIFICATION_TYPE.PAYMENT_COMPLETED
        : NOTIFICATION_TYPE.PAYMENT_INITIATED,
    title: 'Payment Update',
    message: `Your payment status is now: ${paymentStatus}`,
  });

  emitPaymentUpdated(payment.farmer, { payment });

  res.json({ success: true, payment });
});

module.exports = { getFarmerPayments, updatePaymentStatus };
