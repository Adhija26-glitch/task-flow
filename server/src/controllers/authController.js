const jwt = require('jsonwebtoken');
const User = require('../models/User');

const userPublic = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role });

async function register(req, res) {
  const { name, email, password } = req.body;
  let role = req.body.role || 'reporter';
  if (role !== 'developer' && role !== 'reporter') {
    return res.status(400).json({ message: 'Invalid role' });
  }
  const user = await User.create({ name, email, password, role });
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  return res.status(201).json({ token, user: userPublic(user) });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  return res.status(200).json({ token, user: userPublic(user) });
}

async function me(req, res) {
  return res.status(200).json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role });
}

module.exports = { register, login, me };
