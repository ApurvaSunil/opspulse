const express = require('express');
const { body, validationResult } = require('express-validator');
const { register, login } = require('../controllers/authController');

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array().map(({ msg, path }) => ({ field: path, message: msg })),
    });
  }
  next();
};

const emailValidation = body('email')
  .isEmail()
  .withMessage('A valid email is required');
const passwordValidation = body('password')
  .isString()
  .withMessage('Password is required')
  .bail()
  .isLength({ min: 6 })
  .withMessage('Password must be at least 6 characters long');

router.post(
  '/register',
  [
    body('name')
      .isString()
      .withMessage('Name is required')
      .bail()
      .trim()
      .notEmpty()
      .withMessage('Name is required'),
    emailValidation,
    passwordValidation,
    validateRequest,
  ],
  register
);
router.post('/login', [emailValidation, passwordValidation, validateRequest], login);

module.exports = router;