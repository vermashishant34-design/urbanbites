import { env } from '../config/env.js';

/**
 * Central error handler. Must be the last middleware registered in `app.js`.
 * Normalises ApiError, Mongoose and duplicate-key errors into one response shape.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((item) => item.message);
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for field "${err.path}"`;
    errors = [];
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate value for a unique field';
    errors = Object.keys(err.keyValue || {});
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token expired';
  }

  if (statusCode >= 500) {
    console.error('[error]', err);
  }

  const body = {
    statusCode,
    success: false,
    message,
    errors,
  };

  if (!env.isProduction) {
    body.stack = err.stack;
  }

  return res.status(statusCode).json(body);
}

export default errorHandler;
