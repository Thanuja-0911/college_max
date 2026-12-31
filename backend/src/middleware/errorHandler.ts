import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response.js';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error('[API Error]:', err);

  if (err.name === 'ZodError') {
    return sendError(res, 'VALIDATION_ERROR', 'Input validation failed', 400, err.errors);
  }

  if (err.code === 'P2002') {
    return sendError(res, 'DUPLICATE_ENTRY', 'A record with this field already exists.', 409);
  }

  if (err.message && err.message.includes('Invalid file type')) {
    return sendError(res, 'INVALID_FILE_TYPE', err.message, 400);
  }

  return sendError(
    res,
    'INTERNAL_SERVER_ERROR',
    process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message || 'Server error',
    500
  );
}
