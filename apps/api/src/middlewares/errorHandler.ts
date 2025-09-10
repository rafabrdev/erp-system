import { Request, Response, NextFunction } from 'express';

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

/**
 * Global error handler middleware
 */
export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Default error values
  let statusCode = 500;
  let message = 'Internal Server Error';
  let isOperational = false;

  // Check if it's an ApiError
  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
  } else if (err instanceof Error) {
    // Handle other errors
    message = err.message || message;
    
    // Handle specific error types
    if (err.name === 'ValidationError') {
      statusCode = 400;
      isOperational = true;
    } else if (err.name === 'UnauthorizedError') {
      statusCode = 401;
      message = 'Unauthorized';
      isOperational = true;
    } else if (err.name === 'CastError') {
      statusCode = 400;
      message = 'Invalid data format';
      isOperational = true;
    }
  }

  // Log error for debugging (only log non-operational errors)
  if (!isOperational) {
    console.error('ERROR:', {
      statusCode,
      message,
      stack: err instanceof Error ? err.stack : undefined,
      timestamp: new Date().toISOString(),
      url: req.url,
      method: req.method,
      ip: req.ip
    });
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: {
      statusCode,
      message: process.env.NODE_ENV === 'production' && !isOperational 
        ? 'Something went wrong!' 
        : message,
      ...(process.env.NODE_ENV === 'development' && {
        stack: err instanceof Error ? err.stack : undefined
      })
    }
  });
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
export const asyncHandler = (fn: Function) => (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const error = new ApiError(404, `Route ${req.originalUrl} not found`);
  next(error);
};
