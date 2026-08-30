const express = require('express');
const {
  listCentres,
  getCentre,
  getCentreSlots,
  createCentre,
  updateCentre,
  addCounter,
  updateCounter,
} = require('../controllers/centreController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', listCentres);
router.get('/:id', getCentre);
router.get('/:id/slots', getCentreSlots);

router.post('/', protect, authorize('ADMIN'), createCentre);
router.patch('/:id', protect, authorize('ADMIN'), updateCentre);
router.post('/:id/counters', protect, authorize('ADMIN'), addCounter);
router.patch('/counters/:counterId', protect, authorize('ADMIN'), updateCounter);

module.exports = router;
