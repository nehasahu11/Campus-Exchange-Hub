const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());

const isValidPassword = (password) =>
  typeof password === 'string' && password.length >= 8;

const isValidRating = (rating) => {
  const n = parseInt(rating);
  return !isNaN(n) && n >= 1 && n <= 5;
};

const validateRequiredFields = (body, fields) => {
  for (const field of fields) {
    const val = body[field];
    if (val === undefined || val === null || val === '') {
      return `${field.replace(/_/g, ' ')} is required.`;
    }
  }
  return null;
};

const validatePagination = (page, limit) => ({
  page:  Math.max(1, parseInt(page)  || 1),
  limit: Math.min(50, Math.max(1, parseInt(limit) || 12)),
});

module.exports = {
  isValidEmail, isValidPassword, isValidRating,
  validateRequiredFields, validatePagination,
};