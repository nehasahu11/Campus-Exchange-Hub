/**
 * Validate email format using RFC-safe regex
 */
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * Validate password strength.
 * Requirements: min 8 chars, at least 1 uppercase, 1 lowercase, 1 digit, 1 special character.
 */
const isValidPassword = (password) => {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password);
};

/**
 * Validate a 10-digit Indian mobile number (starts with 6–9)
 */
const isValidPhone = (phone) => {
  return /^[6-9]\d{9}$/.test(phone);
};

/**
 * Check that all required fields exist and are non-empty in a request body.
 * Returns an error message string if validation fails, null if valid.
 *
 * @param {Object}   body   - req.body
 * @param {string[]} fields - Array of required field names
 * @returns {string|null}
 */
const validateRequiredFields = (body, fields) => {
  for (const field of fields) {
    const value = body[field];
    if (value === undefined || value === null || String(value).trim() === '') {
      const label = field.replace(/_/g, ' ');
      return `The field '${label}' is required.`;
    }
  }
  return null;
};

/**
 * Validate product listing type
 */
const isValidListingType = (type) => {
  return ['sell', 'rent', 'exchange', 'donate'].includes(type);
};

/**
 * Validate product condition
 */
const isValidCondition = (condition) => {
  return ['new', 'like_new', 'good', 'fair', 'poor'].includes(condition);
};

/**
 * Validate price — must be a non-negative finite number
 */
const isValidPrice = (price) => {
  const num = parseFloat(price);
  return !isNaN(num) && isFinite(num) && num >= 0;
};

/**
 * Validate rating — must be an integer between 1 and 5 inclusive
 */
const isValidRating = (rating) => {
  const num = parseInt(rating, 10);
  return Number.isInteger(num) && num >= 1 && num <= 5;
};

/**
 * Sanitize and clamp pagination query parameters.
 * @param {*} page  - Raw page value from req.query
 * @param {*} limit - Raw limit value from req.query
 * @returns {{ page: number, limit: number }}
 */
const validatePagination = (page, limit) => {
  return {
    page:  Math.max(1, parseInt(page)  || 1),
    limit: Math.min(50, Math.max(1, parseInt(limit) || 12)),
  };
};

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  validateRequiredFields,
  isValidListingType,
  isValidCondition,
  isValidPrice,
  isValidRating,
  validatePagination,
};