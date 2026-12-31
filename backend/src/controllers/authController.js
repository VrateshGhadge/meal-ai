const User = require('../models/user');
const jwt = require('jsonwebtoken');
const HttpError = require('../utils/HttpError');

const SESSION_LENGTH = '7d';

function sendSession(res, status, message, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: SESSION_LENGTH });
  const { password: _, ...userWithoutPassword } = user.toObject();
  res.status(status).json({ success: true, message, data: { token, user: userWithoutPassword } });
}

async function registerUser(req, res) {
  const { username, email, password } = req.valid.body;

  let user;
  try {
    user = await User.create({ username, email, password });
  } catch (err) {
    if (err.code !== 11000) throw err;
    throw new HttpError(409, err.keyPattern?.username ? 'Username already taken' : 'User already exists');
  }

  sendSession(res, 201, 'User created successfully', user);
}

async function loginUser(req, res) {
  const { email, password } = req.valid.body;

  const user = await User.findOne({ email });
  if (!user || !await user.comparePassword(password)) {
    throw new HttpError(401, 'Invalid credentials');
  }

  sendSession(res, 200, 'Logged in successfully', user);
}

module.exports = {
    registerUser,
    loginUser
};
