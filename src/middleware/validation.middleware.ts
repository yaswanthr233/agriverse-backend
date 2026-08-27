import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../common/errors';
import { FieldValidationError } from '../common/ApiResponse';

interface ValidationSchemas {
  body?: ZodSchema<any>;
  query?: ZodSchema<any>;
  params?: ZodSchema<any>;
}

export function validateRequest(schemas: ValidationSchemas) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const fieldErrors: FieldValidationError[] = [];

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        collectZodErrors(result.error, fieldErrors);
      } else {
        req.body = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        collectZodErrors(result.error, fieldErrors);
      } else {
        req.query = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        collectZodErrors(result.error, fieldErrors);
      } else {
        req.params = result.data;
      }
    }

    if (fieldErrors.length > 0) {
      return next(new ValidationError(fieldErrors));
    }

    next();
  };
}

function collectZodErrors(error: ZodError, fieldErrors: FieldValidationError[]) {
  for (const issue of error.issues) {
    const field = issue.path.join('.');
    fieldErrors.push({
      field: field || 'request',
      message: issue.message,
    });
  }
}
