import { registerUser, loginUser } from '../services/auth.service.js';
import { createToken, SESSION_COOKIE, sessionCookieOptions } from '../utils/session.js';

function sessionResponse(req, user) {
  const { config, today } = req.app.locals;
  return { user, today: today(), timeZone: config.timeZone };
}

function setSession(req, res, user, status = 200) {
  const { config } = req.app.locals;
  const token = createToken(user.id, config.jwtSecret);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(config),
    maxAge: 8 * 60 * 60 * 1000,
  });
  res.status(status).json(sessionResponse(req, user));
}

export async function register(req, res) {
  const user = await registerUser(req.app.locals.pool, req.validated.body);
  setSession(req, res, user, 201);
}

export async function login(req, res) {
  const user = await loginUser(req.app.locals.pool, req.validated.body);
  setSession(req, res, user);
}

export function me(req, res) {
  res.json(sessionResponse(req, req.user));
}

export function logout(req, res) {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions(req.app.locals.config));
  res.sendStatus(204);
}
