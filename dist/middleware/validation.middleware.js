"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateRequest = validateRequest;
const errors_1 = require("../common/errors");
function validateRequest(schemas) {
    return async (req, _res, next) => {
        const fieldErrors = [];
        if (schemas.body) {
            const result = schemas.body.safeParse(req.body);
            if (!result.success) {
                collectZodErrors(result.error, fieldErrors);
            }
            else {
                req.body = result.data;
            }
        }
        if (schemas.query) {
            const result = schemas.query.safeParse(req.query);
            if (!result.success) {
                collectZodErrors(result.error, fieldErrors);
            }
            else {
                req.query = result.data;
            }
        }
        if (schemas.params) {
            const result = schemas.params.safeParse(req.params);
            if (!result.success) {
                collectZodErrors(result.error, fieldErrors);
            }
            else {
                req.params = result.data;
            }
        }
        if (fieldErrors.length > 0) {
            return next(new errors_1.ValidationError(fieldErrors));
        }
        next();
    };
}
function collectZodErrors(error, fieldErrors) {
    for (const issue of error.issues) {
        const field = issue.path.join('.');
        fieldErrors.push({
            field: field || 'request',
            message: issue.message,
        });
    }
}
