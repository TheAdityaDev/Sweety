import { z } from 'zod';
import { findUserById } from '../services/auth.service.js';
import { SESSION_COOKIE, verifyToken } from '../utils/session.js';
import { HttpError } from '../utils/http-error.js';

export async function authenticate(req, res, next) {
  const { pool, config } = req.app.locals;
  let userId;
  try {
    const payload = verifyToken(req.cookies[SESSION_COOKIE], config.jwtSecret);
    userId = z.string().uuid().parse(payload.sub);
  } catch {
    throw new HttpError(401, 'Please log in to continue.');
  }

  const user = await findUserById(pool, userId);
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  req.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role)
      return next(new HttpError(403, 'You do not have permission for this action.'));
    next();
  };
}
