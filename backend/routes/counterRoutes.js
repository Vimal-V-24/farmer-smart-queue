const express = require('express');
const {
  callNext,
  startService,
  completeService,
  skipToken,
  markAbsent,
  recallToken,
} = require('../controllers/counterController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('STAFF', 'ADMIN'));

router.post('/:id/call-next', callNext);
router.post('/:id/start', startService);
router.post('/:id/complete', completeService);
router.post('/:id/skip', skipToken);
router.post('/:id/absent', markAbsent);
router.post('/recall/:tokenId', recallToken);

module.exports = router;
