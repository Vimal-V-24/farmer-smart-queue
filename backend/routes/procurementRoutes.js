const express = require('express');
const {
  getProcurement,
  myProcurements,
  updateProcurementStatus,
  getProcurementByToken,
} = require('../controllers/procurementController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/my', protect, authorize('FARMER'), myProcurements);
router.get('/by-token/:tokenId', protect, authorize('STAFF', 'ADMIN'), getProcurementByToken);
router.get('/:id', protect, getProcurement);
router.patch('/:id/status', protect, authorize('STAFF', 'ADMIN'), updateProcurementStatus);

module.exports = router;
