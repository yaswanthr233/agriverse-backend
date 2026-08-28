export class AppError extends Error {
  constructor(message, statusCode = 500, errorCode = 'SERVER_ERROR', errors = []) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ResourceNotFoundError extends AppError {
  constructor(message = 'The requested endpoint or resource was not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class DuplicateResourceError extends AppError {
  constructor(message = 'Resource already exists') {
    super(message, 409, 'ALREADY_EXISTS');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication is required', errorCode = 'INVALID_CREDENTIALS') {
    super(message, 401, errorCode);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to access this resource') {
    super(message, 403, 'FORBIDDEN_ACCESS');
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request parameters', errorCode = 'INVALID_REQUEST') {
    super(message, 400, errorCode);
  }
}

export class ValidationError extends AppError {
  constructor(errors, message = 'Validation failed for request fields') {
    super(message, 400, 'VALIDATION_ERROR', errors);
  }
}
