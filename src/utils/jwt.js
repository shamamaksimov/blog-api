const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'super_secret_key_change_me';

exports.signAccessToken = (payload) =>
  jwt.sign(payload, SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });

exports.verifyAccessToken = (token) =>
  jwt.verify(token, SECRET);