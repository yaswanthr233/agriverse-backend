import { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError } from '../common/errors';
import { ApiResponse } from '../common/ApiResponse';
import { Prisma } from '@prisma/client';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  // Check for body-parser syntax error
  if (err instanceof SyntaxError && 'body' in err) {
    return res
      .status(400)
      .json(ApiResponse.error('Malformed or unreadable JSON request body', 'INVALID_REQUEST'));
  }

  // Handle custom ValidationError
  if (err instanceof ValidationError) {
    return res.status(err.statusCode).json(ApiResponse.validationError(err.errors));
  }

  // Handle custom AppError hierarchy
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(ApiResponse.error(err.message, err.errorCode, err.errors));
  }

  // Handle Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const targetStr = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : String(err.meta?.target || '');
      let message = `An entity with this ${targetStr || 'field'} already exists.`;
      if (targetStr.toLowerCase().includes('email')) {
        message = 'An account with this email address already exists.';
      } else if (targetStr.toLowerCase().includes('phone')) {
        message = 'An account with this phone number already exists.';
      }
      return res.status(409).json(ApiResponse.error(message, 'ALREADY_EXISTS'));
    }
    if (err.code === 'P2025') {
      return res
        .status(404)
        .json(ApiResponse.error('The requested record was not found.', 'NOT_FOUND'));
    }
  }

  // Handle Prisma validation errors (e.g. unknown arguments or invalid types)
  if (err instanceof Prisma.PrismaClientValidationError) {
    return res
      .status(400)
      .json(ApiResponse.error('Invalid request data format or missing required fields.', 'INVALID_REQUEST'));
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res
      .status(401)
      .json(ApiResponse.error('Authentication token is invalid or has expired.', 'INVALID_TOKEN'));
  }

  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(400)
        .json(ApiResponse.error('Uploaded file exceeds maximum allowed size (10 MB)', 'INVALID_REQUEST'));
    }
    return res.status(400).json(ApiResponse.error(err.message, 'INVALID_REQUEST'));
  }

  // Log unexpected errors
  console.error('[errorHandler] Uncaught application exception:', err);

  return res
    .status(500)
    .json(ApiResponse.error('An unexpected error occurred', 'SERVER_ERROR'));
}
