const ProcurementCentre = require('../models/ProcurementCentre');
const Counter = require('../models/Counter');
const Slot = require('../models/Slot');
const QueueToken = require('../models/QueueToken');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { todayString, ACTIVE_STATUSES } = require('../services/queueEngine');
const { COUNTER_STATUS } = require('../config/constants');

// @desc  List all active centres with a live status summary
// @route GET /api/centres
const listCentres = asyncHandler(async (req, res) => {
  const centres = await ProcurementCentre.find({ isActive: true })
    .populate('supportedCrops', 'name unit')
    .populate('supportedServices', 'name avgDurationMinutes')
    .lean();

  const day = todayString();

  const withStatus = await Promise.all(
    centres.map(async (centre) => {
      const [waitingCount, activeCounters] = await Promise.all([
        QueueToken.countDocuments({
          procurementCentre: centre._id,
          day,
          status: { $in: ACTIVE_STATUSES },
        }),
        Counter.countDocuments({ procurementCentre: centre._id, status: COUNTER_STATUS.ACTIVE }),
      ]);
      const occupancyPct = centre.centreCapacity
        ? Math.round((centre.currentOccupancy / centre.centreCapacity) * 100)
        : 0;
      return {
        ...centre,
        waitingCount,
        activeCounters,
        occupancyPct,
      };
    })
  );

  res.json({ success: true, centres: withStatus });
});

// @desc  Get a single centre
// @route GET /api/centres/:id
const getCentre = asyncHandler(async (req, res) => {
  const centre = await ProcurementCentre.findById(req.params.id)
    .populate('supportedCrops')
    .populate('supportedServices');
  if (!centre) throw new ApiError(404, 'Procurement centre not found');
  const counters = await Counter.find({ procurementCentre: centre._id })
    .populate('servicesHandled', 'name')
    .populate({
      path: 'currentToken',
      populate: [
        { path: 'farmer', select: 'fullName farmerId' },
        { path: 'crop', select: 'name unit' },
        { path: 'service', select: 'name avgDurationMinutes' },
      ],
    });
  res.json({ success: true, centre, counters });
});

// @desc  Get slots for a centre on a given date, with crowd level
// @route GET /api/centres/:id/slots?date=YYYY-MM-DD
const getCentreSlots = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const date = req.query.date || todayString();

  const slots = await Slot.find({ procurementCentre: id, date }).sort('startTime').lean();

  const withCrowd = slots.map((s) => {
    const ratio = s.capacity > 0 ? s.bookedCount / s.capacity : 0;
    const crowdLevel = ratio < 0.5 ? 'LOW' : ratio < 0.85 ? 'MEDIUM' : 'HIGH';
    return { ...s, crowdLevel, available: Math.max(0, s.capacity - s.bookedCount) };
  });

  // Recommend the least crowded slot that still has availability.
  const recommended = withCrowd
    .filter((s) => s.available > 0)
    .sort((a, b) => a.bookedCount / a.capacity - b.bookedCount / b.capacity)[0];

  res.json({ success: true, slots: withCrowd, recommendedSlotId: recommended?._id || null });
});

// @desc  Create a procurement centre
// @route POST /api/centres  (Admin)
const createCentre = asyncHandler(async (req, res) => {
  const centre = await ProcurementCentre.create(req.body);
  res.status(201).json({ success: true, centre });
});

// @desc  Update a procurement centre (capacity, operating hours, etc.)
// @route PATCH /api/centres/:id (Admin)
const updateCentre = asyncHandler(async (req, res) => {
  const centre = await ProcurementCentre.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!centre) throw new ApiError(404, 'Procurement centre not found');
  res.json({ success: true, centre });
});

// @desc  Add a counter to a centre
// @route POST /api/centres/:id/counters (Admin)
const addCounter = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const centre = await ProcurementCentre.findById(id);
  if (!centre) throw new ApiError(404, 'Procurement centre not found');

  const counter = await Counter.create({
    label: req.body.label,
    procurementCentre: id,
    servicesHandled: req.body.servicesHandled || [],
  });
  res.status(201).json({ success: true, counter });
});

// @desc  Enable/disable a counter
// @route PATCH /api/centres/counters/:counterId (Admin)
const updateCounter = asyncHandler(async (req, res) => {
  const counter = await Counter.findByIdAndUpdate(
    req.params.counterId,
    { status: req.body.status },
    { new: true }
  );
  if (!counter) throw new ApiError(404, 'Counter not found');
  res.json({ success: true, counter });
});

module.exports = {
  listCentres,
  getCentre,
  getCentreSlots,
  createCentre,
  updateCentre,
  addCounter,
  updateCounter,
};
