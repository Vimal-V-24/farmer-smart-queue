const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Runs after express-validator check(...) middlewares and turns failures into ApiError.
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed', errors.array());
  }
  next();
};
