const Counter = require('../models/Counter');
const QueueToken = require('../models/QueueToken');
const Procurement = require('../models/Procurement');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  recalculateCentreQueue,
  getOrderedActiveQueue,
  todayString,
} = require('../services/queueEngine');
const {
  emitQueueUpdated,
  emitTokenCalled,
  emitCounterUpdated,
  emitProcurementUpdated,
} = require('../services/socket');
const { createNotification } = require('../services/notificationService');
const { QUEUE_STATUS, NOTIFICATION_TYPE, PROCUREMENT_STAGE } = require('../config/constants');

// @desc  Call the next appropriate token in the unified queue to this counter
// @route POST /api/counters/:id/call-next
const callNext = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) throw new ApiError(404, 'Counter not found');
  if (counter.currentToken) {
    throw new ApiError(400, 'This counter is already serving a token. Complete or skip it first.');
  }

  const day = todayString();
  const ordered = await getOrderedActiveQueue(counter.procurementCentre, day);

  const eligible = ordered.filter((t) => {
    if (t.status !== QUEUE_STATUS.WAITING && t.status !== QUEUE_STATUS.CHECKED_IN) return false;
    if (counter.servicesHandled?.length) {
      return counter.servicesHandled.some((s) => String(s) === String(t.service._id || t.service));
    }
    return true;
  });

  if (!eligible.length) {
    throw new ApiError(404, 'No waiting farmers in the queue for this counter right now');
  }

  const next = eligible[0];

  const token = await QueueToken.findByIdAndUpdate(
    next._id,
    { status: QUEUE_STATUS.CALLED, counter: counter._id, calledAt: new Date() },
    { new: true }
  ).populate('farmer', 'fullName farmerId');

  counter.currentToken = token._id;
  await counter.save();

  await createNotification({
    farmer: token.farmer._id,
    type: NOTIFICATION_TYPE.TOKEN_CALLED,
    title: 'Your Turn!',
    message: `Token ${token.tokenNumber}, please proceed to ${counter.label}.`,
  });

  const orderedAfter = await recalculateCentreQueue(counter.procurementCentre, day);
  emitQueueUpdated(counter.procurementCentre, { queue: orderedAfter });
  emitTokenCalled(counter.procurementCentre, {
    tokenNumber: token.tokenNumber,
    counterLabel: counter.label,
    farmerName: token.farmer.fullName,
    announcement: `Token ${token.tokenNumber} please proceed to ${counter.label}.`,
  });
  emitCounterUpdated(counter.procurementCentre, { counter });

  res.json({ success: true, token, counter });
});

// @desc  Mark the called token as now being served (staff started work)
// @route POST /api/counters/:id/start
const startService = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter || !counter.currentToken) throw new ApiError(400, 'No token currently called at this counter');

  const token = await QueueToken.findByIdAndUpdate(
    counter.currentToken,
    { status: QUEUE_STATUS.SERVING, servingStartedAt: new Date() },
    { new: true }
  );

  await Procurement.findOneAndUpdate(
    { queueToken: token._id },
    {
      stage: PROCUREMENT_STAGE.VERIFICATION,
      $push: { stageHistory: { stage: PROCUREMENT_STAGE.VERIFICATION } },
    }
  );

  const orderedAfter = await recalculateCentreQueue(counter.procurementCentre, token.day);
  emitQueueUpdated(counter.procurementCentre, { queue: orderedAfter });

  res.json({ success: true, token });
});

// @desc  Complete the current token at a counter
// @route POST /api/counters/:id/complete
const completeService = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter || !counter.currentToken) throw new ApiError(400, 'No token currently active at this counter');

  const token = await QueueToken.findByIdAndUpdate(
    counter.currentToken,
    { status: QUEUE_STATUS.COMPLETED, completedAt: new Date() },
    { new: true }
  );

  counter.currentToken = null;
  await counter.save();

  await createNotification({
    farmer: token.farmer,
    type: NOTIFICATION_TYPE.PROCUREMENT_COMPLETED,
    title: 'Service Completed',
    message: `Your token ${token.tokenNumber} has been served. Thank you!`,
  });

  const orderedAfter = await recalculateCentreQueue(counter.procurementCentre, token.day);
  emitQueueUpdated(counter.procurementCentre, { queue: orderedAfter });
  emitCounterUpdated(counter.procurementCentre, { counter });

  res.json({ success: true, token, counter });
});

// @desc  Temporarily skip the current token (goes back into WAITING, keeps position logic simple by re-joining at back)
// @route POST /api/counters/:id/skip
const skipToken = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter || !counter.currentToken) throw new ApiError(400, 'No token currently active at this counter');

  const token = await QueueToken.findByIdAndUpdate(
    counter.currentToken,
    { status: QUEUE_STATUS.WAITING, counter: null, skippedAt: new Date(), joinedAt: new Date() },
    { new: true }
  );

  counter.currentToken = null;
  await counter.save();

  const orderedAfter = await recalculateCentreQueue(counter.procurementCentre, token.day);
  emitQueueUpdated(counter.procurementCentre, { queue: orderedAfter });
  emitCounterUpdated(counter.procurementCentre, { counter });

  res.json({ success: true, token, counter });
});

// @desc  Mark the current token's farmer as absent
// @route POST /api/counters/:id/absent
const markAbsent = asyncHandler(async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter || !counter.currentToken) throw new ApiError(400, 'No token currently active at this counter');

  const token = await QueueToken.findByIdAndUpdate(
    counter.currentToken,
    { status: QUEUE_STATUS.ABSENT, absentAt: new Date() },
    { new: true }
  );

  counter.currentToken = null;
  await counter.save();

  const orderedAfter = await recalculateCentreQueue(counter.procurementCentre, token.day);
  emitQueueUpdated(counter.procurementCentre, { queue: orderedAfter });
  emitCounterUpdated(counter.procurementCentre, { counter });

  res.json({ success: true, token, counter });
});

// @desc  Recall a token (from ABSENT/SKIPPED back to WAITING)
// @route POST /api/counters/recall/:tokenId
const recallToken = asyncHandler(async (req, res) => {
  const token = await QueueToken.findById(req.params.tokenId);
  if (!token) throw new ApiError(404, 'Token not found');
  if (![QUEUE_STATUS.ABSENT, QUEUE_STATUS.SKIPPED].includes(token.status)) {
    throw new ApiError(400, `Token in status ${token.status} cannot be recalled`);
  }

  token.status = QUEUE_STATUS.WAITING;
  token.joinedAt = new Date();
  token.counter = null;
  await token.save();

  const orderedAfter = await recalculateCentreQueue(token.procurementCentre, token.day);
  emitQueueUpdated(token.procurementCentre, { queue: orderedAfter });

  res.json({ success: true, token });
});

module.exports = {
  callNext,
  startService,
  completeService,
  skipToken,
  markAbsent,
  recallToken,
};
