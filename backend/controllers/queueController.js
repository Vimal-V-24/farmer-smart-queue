const QueueToken = require('../models/QueueToken');
const Counter = require('../models/Counter');
const ProcurementCentre = require('../models/ProcurementCentre');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  getOrderedActiveQueue,
  getActiveCounterCount,
  countAheadOf,
  todayString,
} = require('../services/queueEngine');
const { QUEUE_STATUS } = require('../config/constants');

// @desc  Get the live unified queue for a centre (staff/display/admin view)
// @route GET /api/queue/:centreId
const getCentreQueue = asyncHandler(async (req, res) => {
  const { centreId } = req.params;
  const day = req.query.day || todayString();

  const ordered = await getOrderedActiveQueue(centreId, day);
  const activeCounters = await getActiveCounterCount(centreId);
  const centre = await ProcurementCentre.findById(centreId).lean();

  const nowServing = await QueueToken.find({
    procurementCentre: centreId,
    day,
    status: QUEUE_STATUS.SERVING,
  })
    .populate('counter', 'label')
    .populate('farmer', 'fullName farmerId')
    .lean();

  const avgWait =
    ordered.length > 0
      ? Math.round(ordered.reduce((sum, t) => sum + (t.estimatedWaitMinutes || 0), 0) / ordered.length)
      : 0;

  res.json({
    success: true,
    centre,
    queue: ordered,
    nowServing,
    activeCounters,
    avgWaitMinutes: avgWait,
    occupancy: centre?.currentOccupancy || 0,
    centreCapacity: centre?.centreCapacity || 0,
  });
});

// @desc  Get status/details for a single token (farmer live-tracking view)
// @route GET /api/queue/token/:tokenId
const getTokenStatus = asyncHandler(async (req, res) => {
  const token = await QueueToken.findById(req.params.tokenId)
    .populate('farmer', 'fullName farmerId')
    .populate('procurementCentre', 'name code')
    .populate('crop', 'name unit')
    .populate('service', 'name avgDurationMinutes')
    .populate('counter', 'label');

  if (!token) throw new ApiError(404, 'Token not found');

  const day = token.day;
  const ordered = await getOrderedActiveQueue(token.procurementCentre._id, day);
  const ahead = countAheadOf(ordered, token._id);

  res.json({ success: true, token, farmersAhead: ahead });
});

// @desc  Get my active token(s) for today
// @route GET /api/queue/my/active
const getMyActiveToken = asyncHandler(async (req, res) => {
  const day = todayString();
  const tokens = await QueueToken.find({
    farmer: req.user._id,
    day,
    status: { $nin: [QUEUE_STATUS.COMPLETED, QUEUE_STATUS.CANCELLED] },
  })
    .populate('procurementCentre', 'name code')
    .populate('crop', 'name unit')
    .populate('service', 'name avgDurationMinutes')
    .populate('counter', 'label')
    .sort('-createdAt');

  res.json({ success: true, tokens });
});

module.exports = { getCentreQueue, getTokenStatus, getMyActiveToken };
