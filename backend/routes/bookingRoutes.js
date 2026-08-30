const express = require('express');
const { createBooking, myBookings, cancelBooking, checkIn } = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('FARMER'));

router.post('/', createBooking);
router.get('/my', myBookings);
router.delete('/:id', cancelBooking);
router.post('/:id/checkin', checkIn);

module.exports = router;
