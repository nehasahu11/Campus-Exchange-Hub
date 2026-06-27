const crypto = require('crypto');

/**
 * Generate a 6-digit numeric OTP string
 */
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Return a Date object 15 minutes from now — used as OTP expiry
 */
const generateOTPExpiry = () => {
  return new Date(Date.now() + 15 * 60 * 1000);
};

/**
 * Format a JS Date or MySQL datetime string into a human-readable date
 * Example: "20 Nov 2024"
 */
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    day:   '2-digit',
    month: 'short',
    year:  'numeric',
  });
};

/**
 * Format a JS Date or MySQL datetime string into a human-readable time
 * Example: "05:00 PM"
 */
const formatTime = (date) => {
  return new Date(`1970-01-01T${date}`).toLocaleTimeString('en-IN', {
    hour:   '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Calculate pagination metadata from query params and total row count.
 * Returns offset for use in SQL LIMIT / OFFSET queries.
 *
 * @param {number|string} page       - Current page (1-indexed)
 * @param {number|string} limit      - Items per page
 * @param {number}        totalCount - Total matching rows from COUNT query
 * @returns {{ currentPage, perPage, totalCount, totalPages, offset }}
 */
const paginate = (page, limit, totalCount) => {
  const currentPage = Math.max(1, parseInt(page)  || 1);
  const perPage     = Math.min(50, Math.max(1, parseInt(limit) || 12));
  const totalPages  = Math.ceil(totalCount / perPage);
  const offset      = (currentPage - 1) * perPage;
  return { currentPage, perPage, totalCount, totalPages, offset };
};

/**
 * Trim a string and collapse internal whitespace to single spaces
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/\s+/g, ' ');
};

/**
 * Build a consistent success response object for API responses
 * @param {string} message
 * @param {*}      data    - Optional payload
 */
const successResponse = (message, data = null) => {
  const response = { success: true, message };
  if (data !== null) response.data = data;
  return response;
};

/**
 * Create an error with a custom HTTP status code.
 * Throw this inside controllers; the global errorHandler will catch it.
 * @param {string} message
 * @param {number} statusCode - HTTP status code (default 500)
 */
const createError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

module.exports = {
  generateOTP,
  generateOTPExpiry,
  formatDate,
  formatTime,
  paginate,
  sanitizeString,
  successResponse,
  createError,
};