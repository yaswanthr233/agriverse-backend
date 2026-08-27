"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiResponse = void 0;
class ApiResponse {
    static success(data, message = 'Operation completed successfully') {
        return {
            success: true,
            message,
            data,
            timestamp: new Date().toISOString(),
        };
    }
    static error(message, errorCode, errors = []) {
        return {
            success: false,
            message,
            errorCode,
            errors,
            timestamp: new Date().toISOString(),
        };
    }
    static validationError(errors) {
        return {
            success: false,
            message: 'Validation failed for request fields',
            errorCode: 'VALIDATION_ERROR',
            errors,
            timestamp: new Date().toISOString(),
        };
    }
    static paginated(content, totalElements, page, size, message = 'Operation completed successfully') {
        const totalPages = Math.ceil(totalElements / size) || 1;
        return this.success({
            content,
            totalElements,
            totalPages,
            size,
            number: page, // 0-indexed page for Spring Data compatibility
        }, message);
    }
}
exports.ApiResponse = ApiResponse;
