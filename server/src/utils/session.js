import jwt from 'jsonwebtoken';

export const SESSION_COOKIE = 'sweety_session';
const options = { issuer: 'sweety', audience: 'sweety-web' };

export function sessionCookieOptions(config) {
  return { httpOnly: true, secure: config.cookieSecure, sameSite: 'strict', path: '/' };
}

export function createToken(userId, secret) {
  return jwt.sign({ sub: userId }, secret, { ...options, algorithm: 'HS256', expiresIn: '8h' });
}

export function verifyToken(token, secret) {
  return jwt.verify(token, secret, { ...options, algorithms: ['HS256'] });
}
