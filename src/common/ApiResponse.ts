export interface FieldValidationError {
  field: string;
  message: string;
}

export interface ApiResponseEnvelope<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errorCode?: string;
  errors?: FieldValidationError[];
  timestamp: string;
}

export class ApiResponse {
  static success<T>(data: T, message = 'Operation completed successfully'): ApiResponseEnvelope<T> {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  static error(
    message: string,
    errorCode: string,
    errors: FieldValidationError[] = []
  ): ApiResponseEnvelope<null> {
    return {
      success: false,
      message,
      errorCode,
      errors,
      timestamp: new Date().toISOString(),
    };
  }

  static validationError(errors: FieldValidationError[]): ApiResponseEnvelope<null> {
    return {
      success: false,
      message: 'Validation failed for request fields',
      errorCode: 'VALIDATION_ERROR',
      errors,
      timestamp: new Date().toISOString(),
    };
  }

  static paginated<T>(
    content: T[],
    totalElements: number,
    page: number,
    size: number,
    message = 'Operation completed successfully'
  ) {
    const totalPages = Math.ceil(totalElements / size) || 1;
    return this.success(
      {
        content,
        totalElements,
        totalPages,
        size,
        number: page, // 0-indexed page for Spring Data compatibility
      },
      message
    );
  }
}
