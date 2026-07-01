/**
 * Express error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Log error stack for developers in non-production
  if (process.env.NODE_ENV !== 'production') {
    console.error('API Error: ', err);
  }

  // Handle specific database issues (Prisma)
  if (err.code && err.code.startsWith('P')) {
    // Prisma common errors
    if (err.code === 'P2002') {
      statusCode = 400;
      message = 'Duplicate field value entered. A record with this unique value already exists.';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Record not found in the database.';
    }
  }

  res.status(statusCode).json({
    success: false,
    message: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};

module.exports = {
  errorHandler
};
