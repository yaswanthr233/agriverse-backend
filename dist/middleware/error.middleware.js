"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const errors_1 = require("../common/errors");
const ApiResponse_1 = require("../common/ApiResponse");
const client_1 = require("@prisma/client");
function errorHandler(err, _req, res, _next) {
    // Check for body-parser syntax error
    if (err instanceof SyntaxError && 'body' in err) {
        return res
            .status(400)
            .json(ApiResponse_1.ApiResponse.error('Malformed or unreadable JSON request body', 'INVALID_REQUEST'));
    }
    // Handle custom ValidationError
    if (err instanceof errors_1.ValidationError) {
        return res.status(err.statusCode).json(ApiResponse_1.ApiResponse.validationError(err.errors));
    }
    // Handle custom AppError hierarchy
    if (err instanceof errors_1.AppError) {
        return res.status(err.statusCode).json(ApiResponse_1.ApiResponse.error(err.message, err.errorCode, err.errors));
    }
    // Handle Prisma known request errors
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
            return res
                .status(409)
                .json(ApiResponse_1.ApiResponse.error(`An entity with this ${target} already exists.`, 'ALREADY_EXISTS'));
        }
        if (err.code === 'P2025') {
            return res
                .status(404)
                .json(ApiResponse_1.ApiResponse.error('The requested record was not found.', 'NOT_FOUND'));
        }
    }
    // Handle Multer upload errors
    if (err.name === 'MulterError') {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res
                .status(400)
                .json(ApiResponse_1.ApiResponse.error('Uploaded file exceeds maximum allowed size (10 MB)', 'INVALID_REQUEST'));
        }
        return res.status(400).json(ApiResponse_1.ApiResponse.error(err.message, 'INVALID_REQUEST'));
    }
    // Log unexpected errors
    console.error('[errorHandler] Uncaught application exception:', err);
    return res
        .status(500)
        .json(ApiResponse_1.ApiResponse.error('An unexpected error occurred', 'SERVER_ERROR'));
}
