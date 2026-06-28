// HTTP Status Codes
export const HttpStatus = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
} as const

// Error Messages
export const ErrorMessages = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  EMAIL_ALREADY_EXISTS: 'Email already registered',
  USER_NOT_FOUND: 'User not found',
  TOKEN_EXPIRED: 'Token has expired',
  INVALID_TOKEN: 'Invalid token',
  VERIFICATION_FAILED: 'Email verification failed',
  PASSWORD_TOO_WEAK: 'Password does not meet complexity requirements',
  VALIDATION_ERROR: 'Validation failed',
  INTERNAL_ERROR: 'Internal server error',
  EMAIL_NOT_VERIFIED: 'Please verify your email address before logging in',
  NOT_FOUND: 'Resource not found'
} as const

// API Response Class
export class ApiResponse<T = any> {
  code: number
  data: T | null
  message?: string

  constructor(data: Partial<ApiResponse<T>> = {}) {
    this.code = data.code ?? HttpStatus.OK
    this.data = data.data ?? null
    if (data.message !== undefined) this.message = data.message
  }
}

// Create success response
export function createSuccessResponse<T>(data?: T, message = ''): ApiResponse<T> {
  return new ApiResponse({
    code: HttpStatus.OK,
    data,
    message
  })
}

// Create error response
export function createErrorResponse<T = unknown>(
  code: number,
  message: string,
  data: T | null = null
): ApiResponse<T> {
  return new ApiResponse({
    code,
    data,
    message
  })
}

