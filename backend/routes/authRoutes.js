const express = require('express');
const { body } = require('express-validator');
const { register, login, me, updateMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('mobile').isLength({ min: 10, max: 13 }).withMessage('Valid mobile number is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('identifier').notEmpty().withMessage('Mobile number or Farmer ID is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.get('/me', protect, me);
router.patch('/me', protect, updateMe);

module.exports = router;
