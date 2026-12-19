const { Router } = require('express');
const { check } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { register, login, me } = require('../controllers/authController');

const router = Router();

router.post('/register', [
  check('name').trim().isLength({ min: 2, max: 50 }),
  check('email').trim().isEmail().toLowerCase(),
  check('password').isLength({ min: 6 }),
  check('role').optional().isIn(['developer', 'reporter'])
], validate, register);

router.post('/login', [
  check('email').trim().isEmail().toLowerCase(),
  check('password').notEmpty()
], validate, login);

router.get('/me', protect, me);

module.exports = router;
