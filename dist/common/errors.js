"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = exports.BadRequestError = exports.ForbiddenError = exports.UnauthorizedError = exports.DuplicateResourceError = exports.ResourceNotFoundError = exports.AppError = void 0;
class AppError extends Error {
    statusCode;
    errorCode;
    errors;
    constructor(message, statusCode = 500, errorCode = 'SERVER_ERROR', errors = []) {
        super(message);
        this.name = this.constructor.name;
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.errors = errors;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class ResourceNotFoundError extends AppError {
    constructor(message = 'The requested endpoint or resource was not found') {
        super(message, 404, 'NOT_FOUND');
    }
}
exports.ResourceNotFoundError = ResourceNotFoundError;
class DuplicateResourceError extends AppError {
    constructor(message = 'Resource already exists') {
        super(message, 409, 'ALREADY_EXISTS');
    }
}
exports.DuplicateResourceError = DuplicateResourceError;
class UnauthorizedError extends AppError {
    constructor(message = 'Authentication is required', errorCode = 'INVALID_CREDENTIALS') {
        super(message, 401, errorCode);
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends AppError {
    constructor(message = 'You do not have permission to access this resource') {
        super(message, 403, 'FORBIDDEN_ACCESS');
    }
}
exports.ForbiddenError = ForbiddenError;
class BadRequestError extends AppError {
    constructor(message = 'Invalid request parameters', errorCode = 'INVALID_REQUEST') {
        super(message, 400, errorCode);
    }
}
exports.BadRequestError = BadRequestError;
class ValidationError extends AppError {
    constructor(errors, message = 'Validation failed for request fields') {
        super(message, 400, 'VALIDATION_ERROR', errors);
    }
}
exports.ValidationError = ValidationError;
