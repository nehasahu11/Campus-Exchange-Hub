const successResponse = (message, data = {}) => ({
  success: true,
  message,
  data,
});

const createError = (message, statusCode = 400) => {
  const error      = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const paginate = (page = 1, limit = 12, total = 0) => {
  const currentPage = Math.max(1, parseInt(page)  || 1);
  const perPage     = Math.min(50, Math.max(1, parseInt(limit) || 12));
  const offset      = (currentPage - 1) * perPage;
  const totalPages  = total > 0 ? Math.ceil(total / perPage) : 1;
  return { currentPage, perPage, offset, totalPages };
};

const sanitizeString = (str) =>
  String(str || '').trim().replace(/[<>]/g, '');

const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
};

const formatTime = (timeStr) => {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':');
  const d = new Date();
  d.setHours(parseInt(h), parseInt(m));
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
};

module.exports = {
  successResponse, createError, paginate,
  sanitizeString, generateOTP, formatDate, formatTime,
};