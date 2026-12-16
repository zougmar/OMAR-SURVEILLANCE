import multer from 'multer';
import { ERROR_CODES } from '@omar/shared';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export function notFound(_req, _res, next) {
  next(new ApiError(404, 'Resource not found', ERROR_CODES.NOT_FOUND));
}

export function errorHandler(error, _req, res, _next) {
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON',
      code: ERROR_CODES.VALIDATION_ERROR,
    });
    return;
  }

  if (error instanceof multer.MulterError || error?.name === 'MulterError') {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({
      success: false,
      message: tooLarge ? 'Image exceeds 5MB' : 'Invalid upload',
      code: tooLarge ? ERROR_CODES.FILE_TOO_LARGE : ERROR_CODES.VALIDATION_ERROR,
    });
    return;
  }

  if (error instanceof ApiError) {
    const body = {
      success: false,
      message: error.message,
      code: error.code,
    };
    if (error.errors) body.errors = error.errors;
    res.status(error.statusCode).json(body);
    return;
  }

  if (error?.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      code: ERROR_CODES.VALIDATION_ERROR,
    });
    return;
  }

  if (error?.code === 11000) {
    res.status(409).json({
      success: false,
      message: 'A record with this value already exists',
      code: ERROR_CODES.CONFLICT,
    });
    return;
  }

  logger.error(error?.stack || error?.message || error);
  res.status(500).json({
    success: false,
    message: env.isProduction ? 'Internal server error' : (error?.message || 'Internal server error'),
    code: ERROR_CODES.INTERNAL_ERROR,
  });
}
