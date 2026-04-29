// Global error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  // Don't expose stack trace in production
  const error = {
    code: err.code || 'SERVER_ERROR',
    message: err.message || 'Internal server error'
  };

  // Return appropriate status code
  const statusCode = err.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    error
  });
};

// 404 handler
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`
    }
  });
};

module.exports = { errorHandler, notFoundHandler };
