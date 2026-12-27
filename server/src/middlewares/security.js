import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../utils/http-error.js';

export const authLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts. Please try again later.' },
  });

export function protectApi(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  // Same-origin API; other origins cannot send this header without CORS permission.
  const { appOrigin } = req.app.locals.config;
  const origin = req.get('Origin');
  if (req.get('X-Sweety-Request') !== '1' || (appOrigin && origin && origin !== appOrigin)) {
    return next(new HttpError(403, 'Request origin could not be verified.'));
  }

  if (['POST', 'PUT', 'PATCH'].includes(req.method) && !req.is('application/json')) {
    return next(new HttpError(415, 'Please send JSON.'));
  }
  next();
}
