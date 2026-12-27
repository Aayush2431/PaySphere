import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const skipInTest = () => env.nodeEnv === 'test';

// Strict limiter for login, register, and password reset (prevents brute-force)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  skip: skipInTest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

// Limiter for financial mutations (transfers & payment orders)
export const financialLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  skip: skipInTest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many payment requests. Please slow down.',
  },
});

// CSRF Origin check for cookie-based endpoints (refresh & logout)
export const verifyOrigin = (req, res, next) => {
  if (env.nodeEnv === 'test') return next();

  const origin = req.headers.origin;
  if (origin && origin !== env.clientUrl) {
    return next(new ApiError(403, 'Cross-site request blocked by origin policy'));
  }
  next();
};