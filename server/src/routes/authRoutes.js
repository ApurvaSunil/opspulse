const express = require('express');
const { body } = require('express-validator');
const { register, login } = require('../controllers/authController');
const validateRequest = require('../middleware/validate');

const router = express.Router();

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