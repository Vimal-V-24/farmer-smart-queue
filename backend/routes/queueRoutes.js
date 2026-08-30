const express = require('express');
const { getCentreQueue, getTokenStatus, getMyActiveToken } = require('../controllers/queueController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/my/active', protect, getMyActiveToken);
router.get('/token/:tokenId', getTokenStatus);
router.get('/:centreId', getCentreQueue);

module.exports = router;
