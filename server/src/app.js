import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { transaction } from './db.js';
import {
  HttpError,
  SLOTS,
  SLOT_ORDER_SQL,
  todayInZone,
  validateReading,
  validateDate,
  validateCredentials,
  reportRange,
  pagination,
  assertId,
} from './domain.js';

const COOKIE = 'sweety_session';
const TOKEN_MS = 8 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 12;
const dummyHash = bcrypt.hashSync('not-a-real-user-password', BCRYPT_ROUNDS);
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });
const readingFields = 'id, reading_date::text AS date, slot, value';

export function createApp({ pool, config, cache = null, clock = () => new Date() }) {
  const app = express();
  const today = () => todayInZone(config.timeZone, clock());
  const cookieOptions = {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'strict',
    path: '/',
  };
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      ...(config.cookieSecure
        ? {}
        : {
            strictTransportSecurity: false,
            contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
          }),
    }),
  );
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    // Cross-origin scripts cannot set this header without a successful CORS preflight.
    // No CORS access is enabled; Vite proxies the API on the same origin.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      if (
        req.get('X-Sweety-Request') !== '1' ||
        (config.appOrigin && req.get('Origin') && req.get('Origin') !== config.appOrigin)
      )
        return next(new HttpError(403, 'Request origin could not be verified.'));
      if (['POST', 'PUT', 'PATCH'].includes(req.method) && !req.is('application/json'))
        return next(new HttpError(415, 'Please send JSON.'));
    }
    next();
  });
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts. Please try again later.' },
  });
  function signIn(res, user) {
    const token = jwt.sign({ sub: user.id }, config.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '8h',
      issuer: 'sweety',
      audience: 'sweety-web',
    });
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: TOKEN_MS });
    return { user: publicUser(user), today: today(), timeZone: config.timeZone };
  }
  async function auth(req, res, next) {
    const token = req.cookies[COOKIE];
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, {
        algorithms: ['HS256'],
        issuer: 'sweety',
        audience: 'sweety-web',
      });
    } catch {
      throw new HttpError(401, 'Please log in to continue.');
    }
    const { rows } = await pool.query('SELECT id, name, email, role FROM users WHERE id=$1', [
      assertId(payload.sub),
    ]);
    if (!rows[0]) throw new HttpError(401, 'Please log in to continue.');
    req.user = rows[0];
    next();
  }
  function patient(req, res, next) {
    if (req.user.role !== 'patient')
      return next(new HttpError(403, 'Only patients can manage readings.'));
    next();
  }
  function doctor(req, res, next) {
    if (req.user.role !== 'doctor')
      return next(new HttpError(403, 'Only doctors can access assigned patients.'));
    next();
  }
  async function changeReading(userId, action) {
    const result = await transaction(pool, async (client) => {
      // Serialize mutations per patient; DB uniqueness is also enforced independently.
      const { rows: users } = await client.query(
        'SELECT report_version FROM users WHERE id=$1 FOR UPDATE',
        [userId],
      );
      if (!users[0]) throw new HttpError(401, 'Please log in to continue.');
      const data = await action(client);
      await client.query('UPDATE users SET report_version=report_version+1 WHERE id=$1', [userId]);
      return { data, oldVersion: users[0].report_version };
    });
    await cache?.invalidate(userId, result.oldVersion);
    return result.data;
  }
  async function validateAvailability(client, userId, reading, excludedId = null) {
    const { rows } = await client.query(
      'SELECT slot FROM readings WHERE user_id=$1 AND reading_date=$2 AND ($3::uuid IS NULL OR id<>$3)',
      [userId, reading.date, excludedId],
    );
    if (rows.length >= 4) throw new HttpError(409, 'You can add only 4 readings per day.');
    if (rows.some((r) => r.slot === reading.slot))
      throw new HttpError(
        409,
        `You already have ${reading.slot === 'morning' ? 'a' : 'an'} ${SLOTS[reading.slot]} reading for this date.`,
        'slot',
      );
  }
  app.get('/api/health', async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  app.post('/api/auth/register', authLimit, async (req, res) => {
    const { name, email, password } = validateCredentials(req.body, true);
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    try {
      const { rows } = await pool.query(
        'INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',
        [randomUUID(), name, email, hash],
      );
      res.status(201).json(signIn(res, rows[0]));
    } catch (error) {
      if (error.code === '23505')
        throw new HttpError(409, 'An account with this email already exists.', 'email');
      throw error;
    }
  });
  app.post('/api/auth/login', authLimit, async (req, res) => {
    const { email, password } = validateCredentials(req.body);
    const { rows } = await pool.query(
      'SELECT id,name,email,role,password_hash FROM users WHERE email=$1',
      [email],
    );
    const user = rows[0];
    const valid = await bcrypt.compare(password, user?.password_hash || dummyHash);
    if (!user || !valid) throw new HttpError(401, 'Invalid email or password.');
    res.json(signIn(res, user));
  });
  app.get('/api/auth/me', auth, (req, res) =>
    res.json({ user: publicUser(req.user), today: today(), timeZone: config.timeZone }),
  );
  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOptions);
    res.status(204).end();
  });

  app.get('/api/readings', auth, patient, async (req, res) => {
    const { page, limit } = pagination(req.query);
    const date = req.query.date === undefined ? null : validateDate(req.query.date, today());
    const { rows } = await pool.query(
      `
      SELECT ${readingFields} FROM readings WHERE user_id=$1 AND ($2::date IS NULL OR reading_date=$2)
      ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}, id LIMIT $3 OFFSET $4`,
      [req.user.id, date, limit, (page - 1) * limit],
    );
    const { rows: counts } = await pool.query(
      'SELECT count(*)::int AS total FROM readings WHERE user_id=$1 AND ($2::date IS NULL OR reading_date=$2)',
      [req.user.id, date],
    );
    res.json({
      data: rows,
      pagination: {
        page,
        limit,
        total: counts[0].total,
        totalPages: Math.ceil(counts[0].total / limit),
      },
    });
  });
  app.post('/api/readings', auth, patient, async (req, res) => {
    const reading = validateReading(req.body, today());
    const data = await changeReading(req.user.id, async (client) => {
      await validateAvailability(client, req.user.id, reading);
      const { rows } = await client.query(
        `INSERT INTO readings(id,user_id,reading_date,slot,value) VALUES($1,$2,$3,$4,$5) RETURNING ${readingFields}`,
        [randomUUID(), req.user.id, reading.date, reading.slot, reading.value],
      );
      return rows[0];
    });
    res.status(201).json(data);
  });
  app.put('/api/readings/:id', auth, patient, async (req, res) => {
    const id = assertId(req.params.id);
    const reading = validateReading(req.body, today());
    const data = await changeReading(req.user.id, async (client) => {
      const found = await client.query('SELECT id FROM readings WHERE id=$1 AND user_id=$2', [
        id,
        req.user.id,
      ]);
      if (!found.rowCount) throw new HttpError(404, 'Reading not found.');
      await validateAvailability(client, req.user.id, reading, id);
      const { rows } = await client.query(
        `UPDATE readings SET reading_date=$3,slot=$4,value=$5,updated_at=now() WHERE id=$1 AND user_id=$2 RETURNING ${readingFields}`,
        [id, req.user.id, reading.date, reading.slot, reading.value],
      );
      return rows[0];
    });
    res.json(data);
  });
  app.delete('/api/readings/:id', auth, patient, async (req, res) => {
    const id = assertId(req.params.id);
    await changeReading(req.user.id, async (client) => {
      const removed = await client.query('DELETE FROM readings WHERE id=$1 AND user_id=$2', [
        id,
        req.user.id,
      ]);
      if (!removed.rowCount) throw new HttpError(404, 'Reading not found.');
    });
    res.status(204).end();
  });
  async function getReport(userId, type, selectedDate) {
    const { start, end } = reportRange(type, selectedDate);
    const { rows: users } = await pool.query('SELECT report_version FROM users WHERE id=$1', [
      userId,
    ]);
    if (!users[0]) throw new HttpError(404, 'Patient not found.');
    const version = users[0].report_version;
    const field = `${type}:${selectedDate}`;
    const cached = await cache?.get(userId, version, field);
    if (cached) return cached;
    // One query provides an internally consistent set for summary and chart.
    const { rows } = await pool.query(
      `SELECT ${readingFields} FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date, ${SLOT_ORDER_SQL}`,
      [userId, start, end],
    );
    const values = rows.map((r) => r.value);
    const count = values.length;
    const summary = {
      highest: count ? Math.max(...values) : null,
      lowest: count ? Math.min(...values) : null,
      average: count ? Math.round((values.reduce((sum, v) => sum + v, 0) / count) * 10) / 10 : null,
      count,
    };
    const data = { type, start, end, summary, readings: rows };
    await cache?.set(userId, version, field, data);
    return data;
  }
  function selected(req) {
    return validateDate(req.query.date ?? today(), today());
  }
  app.get('/api/reports/:type', auth, patient, async (req, res) =>
    res.json(await getReport(req.user.id, req.params.type, selected(req))),
  );
  app.get('/api/doctor/patients', auth, doctor, async (req, res) => {
    const { rows } = await pool.query(
      `SELECT u.id,u.name FROM doctor_patients a JOIN users u ON u.id=a.patient_id WHERE a.doctor_id=$1 AND u.role='patient' ORDER BY u.name,u.id`,
      [req.user.id],
    );
    res.json({ data: rows });
  });
  app.get('/api/doctor/patients/:id/reports/:type', auth, doctor, async (req, res) => {
    const id = assertId(req.params.id);
    const assignment = await pool.query(
      `SELECT 1 FROM doctor_patients a JOIN users u ON u.id=a.patient_id WHERE a.doctor_id=$1 AND a.patient_id=$2 AND u.role='patient'`,
      [req.user.id, id],
    );
    if (!assignment.rowCount) throw new HttpError(404, 'Patient not found.');
    res.json(await getReport(id, req.params.type, selected(req)));
  });
  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
  const clientDir = resolve(import.meta.dirname, '../../client/dist');
  if (existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get(/.*/, (req, res) => res.sendFile(resolve(clientDir, 'index.html')));
  }
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError)
      return res
        .status(error.status)
        .json({ message: error.message, ...(error.field ? { field: error.field } : {}) });
    if (error.type === 'entity.parse.failed')
      return res.status(400).json({ message: 'Invalid JSON body.' });
    if (error.type === 'entity.too.large')
      return res.status(413).json({ message: 'Request body is too large.' });
    if (error.code === '23505')
      return res
        .status(409)
        .json({ message: 'This slot is already recorded for the selected date.', field: 'slot' });
    console.error('API error:', error.code || error.name); // never log patient data or credentials
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  return app;
}
