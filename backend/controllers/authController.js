const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');
const { ROLES } = require('../config/constants');

// @desc  Register a farmer (staff/admin are created by an existing admin)
// @route POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { fullName, mobile, email, password, village, district, state, preferredLanguage } =
    req.body;

  const existing = await User.findOne({ mobile });
  if (existing) throw new ApiError(409, 'A user with this mobile number already exists');

  const user = await User.create({
    fullName,
    mobile,
    email,
    password,
    village,
    district,
    state,
    preferredLanguage,
    role: ROLES.FARMER,
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    token,
    user: sanitize(user),
  });
});

// @desc  Login for farmer, staff or admin
// @route POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body; // identifier = mobile or farmerId

  const user = await User.findOne({
    $or: [{ mobile: identifier }, { farmerId: identifier }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid credentials');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated');
  }

  const token = signToken(user);
  res.json({ success: true, token, user: sanitize(user) });
});

// @desc  Get current logged in user
// @route GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: sanitize(req.user) });
});

// @desc  Update own profile
// @route PATCH /api/auth/me
const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['fullName', 'email', 'village', 'district', 'state', 'preferredLanguage'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  });
  await req.user.save();
  res.json({ success: true, user: sanitize(req.user) });
});

function sanitize(user) {
  const obj = user.toObject ? user.toObject() : user;
  delete obj.password;
  return obj;
}

module.exports = { register, login, me, updateMe };
