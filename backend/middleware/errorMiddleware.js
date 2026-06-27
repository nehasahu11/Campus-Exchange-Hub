/**
 * Global Express error handler.
 * Catches any error passed via next(err) from any controller.
 * Must have exactly 4 parameters for Express to recognize it as an error handler.
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${new Date().toISOString()} — ${req.method} ${req.originalUrl}`);
  console.error(err.stack || err.message);

  // MySQL: duplicate entry (e.g. email already registered)
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with this information already exists.',
    });
  }

  // MySQL: foreign key constraint — referenced row doesn't exist
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message    = err.message    || 'An unexpected server error occurred.';

  res.status(statusCode).json({
    success: false,
    message,
    // Expose stack trace only in development for debugging
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

/**
 * 404 handler for API routes that don't match any defined route.
 * Mounted specifically under /api so it never fires for frontend page routes.
 */
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route ${req.method} ${req.originalUrl} not found.`,
  });
};

module.exports = { errorHandler, notFound };