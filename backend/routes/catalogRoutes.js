const express = require('express');
const Crop = require('../models/Crop');
const Service = require('../models/Service');
const asyncHandler = require('../utils/asyncHandler');

// Public read-only catalog endpoints - farmers and the kiosk need these to
// populate crop/service dropdowns without admin privileges.
const router = express.Router();

router.get(
  '/crops',
  asyncHandler(async (req, res) => {
    const crops = await Crop.find({ isActive: true }).sort('name');
    res.json({ success: true, crops });
  })
);

router.get(
  '/services',
  asyncHandler(async (req, res) => {
    const services = await Service.find({ isActive: true }).sort('name');
    res.json({ success: true, services });
  })
);

module.exports = router;
