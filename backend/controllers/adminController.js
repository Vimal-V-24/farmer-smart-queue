const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');
const Counter = require('../models/Counter');
const Crop = require('../models/Crop');
const Service = require('../models/Service');
const QueueToken = require('../models/QueueToken');
const Payment = require('../models/Payment');
const Procurement = require('../models/Procurement');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { todayString, ACTIVE_STATUSES } = require('../services/queueEngine');
const { QUEUE_STATUS, SOURCE_TYPE, PAYMENT_STATUS } = require('../config/constants');

// @desc  Aggregate dashboard summary across all centres (or one, via ?centreId=)
// @route GET /api/admin/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const day = req.query.day || todayString();
  const centreFilter = req.query.centreId ? { procurementCentre: req.query.centreId } : {};

  const [
    totalFarmers,
    tokensToday,
    onlineTokens,
    kioskTokens,
    waitingTokens,
    completedTokens,
    activeCounters,
    centres,
  ] = await Promise.all([
    User.countDocuments({ role: 'FARMER' }),
    QueueToken.countDocuments({ day, ...centreFilter }),
    QueueToken.countDocuments({ day, sourceType: SOURCE_TYPE.ONLINE, ...centreFilter }),
    QueueToken.countDocuments({ day, sourceType: SOURCE_TYPE.KIOSK, ...centreFilter }),
    QueueToken.countDocuments({ day, status: { $in: ACTIVE_STATUSES }, ...centreFilter }),
    QueueToken.countDocuments({ day, status: QUEUE_STATUS.COMPLETED, ...centreFilter }),
    Counter.countDocuments({ status: 'ACTIVE', ...centreFilter }),
    ProcurementCentre.find(centreFilter.procurementCentre ? { _id: centreFilter.procurementCentre } : {}).lean(),
  ]);

  const completedList = await QueueToken.find({
    day,
    status: QUEUE_STATUS.COMPLETED,
    ...centreFilter,
  }).select('estimatedWaitMinutes');
  const avgWaitMinutes = completedList.length
    ? Math.round(completedList.reduce((s, t) => s + (t.estimatedWaitMinutes || 0), 0) / completedList.length)
    : 0;

  const totalOccupancy = centres.reduce((s, c) => s + (c.currentOccupancy || 0), 0);
  const totalCapacity = centres.reduce((s, c) => s + (c.centreCapacity || 0), 0);

  const [procurementStats, paymentStats] = await Promise.all([
    Procurement.aggregate([
      { $group: { _id: '$stage', count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $group: { _id: '$paymentStatus', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
    ]),
  ]);

  res.json({
    success: true,
    day,
    stats: {
      totalFarmers,
      tokensToday,
      onlineTokens,
      kioskTokens,
      waitingFarmers: waitingTokens,
      completedFarmers: completedTokens,
      activeCounters,
      centreOccupancy: totalCapacity ? Math.round((totalOccupancy / totalCapacity) * 100) : 0,
      queueLoad: waitingTokens,
      avgWaitMinutes,
      procurementStats,
      paymentStats,
    },
  });
});

// @desc  Queue analytics time series (last N days) for charts
// @route GET /api/admin/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days || '7', 10);
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().slice(0, 10);

  const rows = await QueueToken.aggregate([
    { $match: { day: { $gte: sinceStr } } },
    {
      $group: {
        _id: '$day',
        total: { $sum: 1 },
        online: { $sum: { $cond: [{ $eq: ['$sourceType', 'ONLINE'] }, 1, 0] } },
        kiosk: { $sum: { $cond: [{ $eq: ['$sourceType', 'KIOSK'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
        avgWait: { $avg: '$estimatedWaitMinutes' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({ success: true, analytics: rows });
});

// ---------- Crops ----------
const listCrops = asyncHandler(async (req, res) => {
  const crops = await Crop.find().sort('name');
  res.json({ success: true, crops });
});
const createCrop = asyncHandler(async (req, res) => {
  const crop = await Crop.create(req.body);
  res.status(201).json({ success: true, crop });
});
const updateCrop = asyncHandler(async (req, res) => {
  const crop = await Crop.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!crop) throw new ApiError(404, 'Crop not found');
  res.json({ success: true, crop });
});

// ---------- Services ----------
const listServices = asyncHandler(async (req, res) => {
  const services = await Service.find().sort('name');
  res.json({ success: true, services });
});
const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(req.body);
  res.status(201).json({ success: true, service });
});
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!service) throw new ApiError(404, 'Service not found');
  res.json({ success: true, service });
});

// ---------- Users ----------
const listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  const users = await User.find(filter).select('-password').sort('-createdAt').limit(500);
  res.json({ success: true, users });
});

const createStaffOrAdmin = asyncHandler(async (req, res) => {
  const { fullName, mobile, email, password, role, assignedCentre } = req.body;
  if (!['STAFF', 'ADMIN'].includes(role)) {
    throw new ApiError(400, 'Role must be STAFF or ADMIN');
  }
  const existing = await User.findOne({ mobile });
  if (existing) throw new ApiError(409, 'A user with this mobile number already exists');

  const user = await User.create({ fullName, mobile, email, password, role, assignedCentre });
  const obj = user.toObject();
  delete obj.password;
  res.status(201).json({ success: true, user: obj });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { new: true }
  ).select('-password');
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user });
});

module.exports = {
  getDashboard,
  getAnalytics,
  listCrops,
  createCrop,
  updateCrop,
  listServices,
  createService,
  updateService,
  listUsers,
  createStaffOrAdmin,
  updateUserStatus,
};
