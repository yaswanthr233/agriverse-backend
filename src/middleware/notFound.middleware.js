import { ApiResponse } from '../utils/ApiResponse.js';

export function notFoundHandler(req, res, _next) {
  return res.status(404).json(
    ApiResponse.error(
      `Resource not found: Cannot ${req.method} ${req.originalUrl}`,
      'NOT_FOUND'
    )
  );
}
