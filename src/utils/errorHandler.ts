import toast from 'react-hot-toast';

export interface AppError {
  code: string;
  message: string;
  details?: any;
  statusCode?: number;
}

export class ApiError extends Error {
  code: string;
  statusCode: number;
  details?: any;

  constructor(message: string, code: string = 'API_ERROR', statusCode: number = 500, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class AuthError extends Error {
  code: string;

  constructor(message: string, code: string = 'AUTH_ERROR') {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export class ValidationError extends Error {
  code: string;
  field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
    this.field = field;
  }
}

/**
 * Global error handler for application errors
 */
export function handleError(error: unknown, context?: string): void {
  console.error(`Error in ${context || 'application'}:`, error);

  if (error instanceof AuthError) {
    toast.error(error.message || 'Authentication failed');
    // Optionally redirect to login
    if (error.code === 'SESSION_EXPIRED' || error.code === 'UNAUTHORIZED') {
      setTimeout(() => {
        window.location.href = '/login';
      }, 1000);
    }
  } else if (error instanceof ValidationError) {
    toast.error(error.message || 'Validation error');
  } else if (error instanceof ApiError) {
    const message = error.message || 'An error occurred';
    if (error.statusCode >= 500) {
      toast.error('Server error. Please try again later.');
    } else {
      toast.error(message);
    }
  } else if (error instanceof Error) {
    toast.error(error.message || 'An unexpected error occurred');
  } else {
    toast.error('An unexpected error occurred');
  }
}

/**
 * Parse Supabase error response
 */
export function parseSupabaseError(error: any): AppError {
  if (!error) {
    return {
      code: 'UNKNOWN_ERROR',
      message: 'An unknown error occurred'
    };
  }

  // Supabase Auth errors
  if (error.message) {
    return {
      code: error.code || 'SUPABASE_ERROR',
      message: error.message,
      details: error.details,
      statusCode: error.status || 500
    };
  }

  // Supabase Function errors
  if (error.error) {
    return {
      code: error.error.code || 'FUNCTION_ERROR',
      message: error.error.message || 'Function invocation failed',
      details: error.error.details
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unknown error occurred',
    details: error
  };
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: any;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delayMs * Math.pow(2, i)));
      }
    }
  }

  throw lastError;
}

/**
 * Safe async function wrapper that handles errors
 */
export function safeAsync<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: string
): (...args: Parameters<T>) => Promise<ReturnType<T> | null> {
  return async (...args: Parameters<T>): Promise<ReturnType<T> | null> => {
    try {
      return await fn(...args);
    } catch (error) {
      handleError(error, context);
      return null;
    }
  };
}
