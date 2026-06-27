const { verifyToken } = require('../config/jwt');
const { pool }        = require('../config/db');

/**
 * Protect middleware — verifies JWT and attaches the user to req.user
 * Use this on any route that requires the user to be logged in
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    const token   = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const [rows] = await pool.query(
      `SELECT id, name, email, avatar_url, is_active
       FROM users
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists or has been deactivated.',
      });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Please log in again.',
      });
    }
    next(error);
  }
};

/**
 * Optional auth middleware — attaches req.user if a valid token
 * is present, but does NOT reject requests without one.
 * Used on public routes that benefit from knowing who is logged in
 * (e.g. marking wishlisted items, showing "can_review" flag).
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token   = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const [rows] = await pool.query(
      `SELECT id, name, email, avatar_url, is_active
       FROM users
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [decoded.id]
    );

    req.user = rows.length > 0 ? rows[0] : null;
    next();
  } catch {
    // Any token error in optional mode → just treat as guest
    req.user = null;
    next();
  }
};

module.exports = { protect, optionalAuth };