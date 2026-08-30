const express = require('express');
const { getFarmerPayments, updatePaymentStatus } = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/:farmerId', protect, getFarmerPayments);
router.patch('/:id', protect, authorize('STAFF', 'ADMIN'), updatePaymentStatus);

module.exports = router;
