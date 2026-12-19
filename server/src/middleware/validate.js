const { validationResult } = require('express-validator');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array().map(({ msg, path }) => ({ field: path, message: msg })),
    });
  }
  next();
};

module.exports = validateRequest;