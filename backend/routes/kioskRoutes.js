const express = require('express');
const { verifyFarmer, generateKioskToken } = require('../controllers/kioskController');

// Kiosk endpoints are intentionally public (the physical kiosk device is the
// authentication boundary) but only expose lookup + token generation.
const router = express.Router();

router.get('/verify/:identifier', verifyFarmer);
router.post('/token', generateKioskToken);

module.exports = router;
