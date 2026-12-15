import rateLimit from 'express-rate-limit';
import { ERROR_CODES } from '@omar/shared';
import { env } from '../config/env.js';

function reject(code) {
  return (_req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many requests',
      code,
    });
  };
}

const quiet = { trustProxy: false, xForwardedForHeader: false };

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  validate: quiet,
  skip: (req) => req.method === 'POST' && String(req.originalUrl || req.path).includes('/tracking/location'),
  handler: reject(ERROR_CODES.RATE_LIMITED),
});

export const locationLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 5000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  validate: quiet,
  keyGenerator: (req) => `user:${req.user?.id || req.user?._id || 'anonymous'}`,
  handler: reject(ERROR_CODES.RATE_LIMITED),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 5000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: quiet,
  handler: reject(ERROR_CODES.RATE_LIMITED),
});
