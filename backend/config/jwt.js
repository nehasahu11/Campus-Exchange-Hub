const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET     = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables.');
}

/**
 * Sign a JWT with a given payload
 * @param {Object} payload - Data to encode (e.g. { id, email })
 * @returns {string} Signed JWT string
 */
const signToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

/**
 * Verify and decode a JWT string
 * @param {string} token
 * @returns {Object} Decoded payload
 * @throws JsonWebTokenError | TokenExpiredError
 */
const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

module.exports = { signToken, verifyToken };