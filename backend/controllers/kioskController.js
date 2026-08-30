const User = require('../models/User');
const QueueToken = require('../models/QueueToken');
const Procurement = require('../models/Procurement');
const Counter = require('../models/Counter');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateTokenNumber } = require('../utils/tokenNumber');
const {
  recalculateCentreQueue,
  todayString,
  countAheadOf,
  getActiveCounterCount,
} = require('../services/queueEngine');
const { emitQueueUpdated } = require('../services/socket');
const { SOURCE_TYPE, QUEUE_STATUS, PROCUREMENT_STAGE } = require('../config/constants');

// @desc  Verify a farmer by Farmer ID or mobile number (kiosk step 2)
// @route GET /api/kiosk/verify/:identifier
const verifyFarmer = asyncHandler(async (req, res) => {
  const { identifier } = req.params;
  const farmer = await User.findOne({
    $or: [{ farmerId: identifier }, { mobile: identifier }],
    role: 'FARMER',
  }).select('fullName farmerId mobile village district');

  if (!farmer) throw new ApiError(404, 'Farmer not found. Please register first or ask staff for help.');
  res.json({ success: true, farmer });
});

// @desc  Generate a walk-in kiosk token. Enters the SAME unified queue as
//        online tokens - no separate kiosk queue exists.
// @route POST /api/kiosk/token
const generateKioskToken = asyncHandler(async (req, res) => {
  const { farmerId, procurementCentre, crop, quantity, service } = req.body;

  const farmer = await User.findOne({ farmerId, role: 'FARMER' });
  if (!farmer) throw new ApiError(404, 'Farmer not found');

  const day = todayString();
  const now = new Date();
  const tokenNumber = await generateTokenNumber(procurementCentre, day);

  const queueToken = await QueueToken.create({
    tokenNumber,
    farmer: farmer._id,
    sourceType: SOURCE_TYPE.KIOSK,
    procurementCentre,
    crop,
    quantity,
    service,
    checkInTime: now,
    joinedAt: now,
    status: QUEUE_STATUS.WAITING,
    day,
  });

  await Procurement.create({
    farmer: farmer._id,
    queueToken: queueToken._id,
    procurementCentre,
    crop,
    declaredQuantity: quantity,
    stage: PROCUREMENT_STAGE.ARRIVED,
    stageHistory: [
      { stage: PROCUREMENT_STAGE.REGISTERED },
      { stage: PROCUREMENT_STAGE.ARRIVED },
    ],
  });

  const ordered = await recalculateCentreQueue(procurementCentre, day);
  const activeCounters = await getActiveCounterCount(procurementCentre);
  const ahead = countAheadOf(ordered, queueToken._id);
  const populatedToken = ordered.find((t) => String(t._id) === String(queueToken._id));

  emitQueueUpdated(procurementCentre, { queue: ordered });

  res.status(201).json({
    success: true,
    token: populatedToken || queueToken,
    farmer,
    farmersAhead: ahead,
    activeCounters,
  });
});

module.exports = { verifyFarmer, generateKioskToken };
