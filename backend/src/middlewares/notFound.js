import { ApiError } from '../utils/ApiError.js';

/**
 * Catches every unmatched route and forwards a 404 to the error handler.
 * Registered after all routes and before `errorHandler`.
 */
export function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export default notFound;
