const express = require('express');
const {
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
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('ADMIN'));

router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);

router.get('/crops', listCrops);
router.post('/crops', createCrop);
router.patch('/crops/:id', updateCrop);

router.get('/services', listServices);
router.post('/services', createService);
router.patch('/services/:id', updateService);

router.get('/users', listUsers);
router.post('/users', createStaffOrAdmin);
router.patch('/users/:id/status', updateUserStatus);

module.exports = router;
