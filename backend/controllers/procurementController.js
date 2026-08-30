const Procurement = require('../models/Procurement');
const Payment = require('../models/Payment');
const Crop = require('../models/Crop');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { emitProcurementUpdated, emitPaymentUpdated } = require('../services/socket');
const { createNotification } = require('../services/notificationService');
const { PROCUREMENT_STAGE, PAYMENT_STATUS, NOTIFICATION_TYPE } = require('../config/constants');

// @desc  Get a procurement record with full stage timeline
// @route GET /api/procurement/:id
const getProcurement = asyncHandler(async (req, res) => {
  const procurement = await Procurement.findById(req.params.id)
    .populate('farmer', 'fullName farmerId')
    .populate('crop', 'name unit baseRatePerUnit')
    .populate('procurementCentre', 'name code')
    .populate('queueToken', 'tokenNumber sourceType status');
  if (!procurement) throw new ApiError(404, 'Procurement record not found');
  res.json({ success: true, procurement });
});

// @desc  Get my procurement records
// @route GET /api/procurement/my
const myProcurements = asyncHandler(async (req, res) => {
  const records = await Procurement.find({ farmer: req.user._id })
    .populate('crop', 'name unit')
    .populate('procurementCentre', 'name code')
    .populate('queueToken', 'tokenNumber sourceType status')
    .sort('-createdAt');
  res.json({ success: true, procurements: records });
});

// @desc  Update procurement stage / record crop verification, weight, quality, approval
// @route PATCH /api/procurement/:id/status
const updateProcurementStatus = asyncHandler(async (req, res) => {
  const { stage, verifiedQuantity, weight, qualityGrade, remarks } = req.body;
  const procurement = await Procurement.findById(req.params.id).populate('crop');
  if (!procurement) throw new ApiError(404, 'Procurement record not found');

  if (verifiedQuantity !== undefined) procurement.verifiedQuantity = verifiedQuantity;
  if (weight !== undefined) procurement.weight = weight;
  if (qualityGrade !== undefined) procurement.qualityGrade = qualityGrade;
  if (remarks !== undefined) procurement.remarks = remarks;

  if (stage) {
    if (!Object.values(PROCUREMENT_STAGE).includes(stage)) {
      throw new ApiError(400, `Invalid stage: ${stage}`);
    }
    procurement.stage = stage;
    procurement.stageHistory.push({ stage });
    if (stage === PROCUREMENT_STAGE.PROCUREMENT_APPROVED) {
      procurement.approvedBy = req.user._id;
    }
  }

  await procurement.save();

  // Auto-create a pending payment once procurement is fully completed.
  if (stage === PROCUREMENT_STAGE.PROCUREMENT_COMPLETED) {
    const existingPayment = await Payment.findOne({ procurement: procurement._id });
    if (!existingPayment) {
      const quantity = procurement.verifiedQuantity || procurement.declaredQuantity;
      const rate = procurement.crop.baseRatePerUnit || 0;
      await Payment.create({
        farmer: procurement.farmer,
        procurement: procurement._id,
        crop: procurement.crop._id,
        quantity,
        rate,
        totalAmount: quantity * rate,
        paymentStatus: PAYMENT_STATUS.PENDING,
      });
      await createNotification({
        farmer: procurement.farmer,
        type: NOTIFICATION_TYPE.PAYMENT_INITIATED,
        title: 'Payment Initiated',
        message: `Payment processing has started for your ${quantity} unit(s) of crop.`,
      });
    }
  }

  await createNotification({
    farmer: procurement.farmer,
    type: NOTIFICATION_TYPE.PROCUREMENT_COMPLETED,
    title: 'Procurement Update',
    message: `Your procurement status is now: ${procurement.stage.replaceAll('_', ' ')}`,
  });

  emitProcurementUpdated(procurement.farmer, { procurement });

  res.json({ success: true, procurement });
});

// @desc  Get the procurement record associated with a queue token (used by staff UI)
// @route GET /api/procurement/by-token/:tokenId
const getProcurementByToken = asyncHandler(async (req, res) => {
  const procurement = await Procurement.findOne({ queueToken: req.params.tokenId }).populate(
    'crop',
    'name unit baseRatePerUnit'
  );
  if (!procurement) throw new ApiError(404, 'No procurement record found for this token');
  res.json({ success: true, procurement });
});

module.exports = { getProcurement, myProcurements, updateProcurementStatus, getProcurementByToken };
