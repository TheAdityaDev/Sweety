export const SLOTS = Object.freeze({
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
});
export const SLOT_ORDER_SQL =
  "CASE slot WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2 WHEN 'after_lunch' THEN 3 ELSE 4 END";
export class HttpError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}
export function todayInZone(timeZone, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01')
    return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
export function validateDate(value, today) {
  if (!validDate(value)) throw new HttpError(400, 'Please select a valid date.', 'date');
  if (value > today) throw new HttpError(400, 'Date cannot be in the future.', 'date');
  return value;
}
export function validateReading(body = {}, today) {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Please enter a reading.');
  const { date, slot, value } = body;
  validateDate(date, today);
  if (typeof slot !== 'string' || !Object.hasOwn(SLOTS, slot))
    throw new HttpError(400, 'Please select a valid time slot.', 'slot');
  if (value === undefined || value === null || value === '')
    throw new HttpError(400, 'Please enter a glucose value.', 'value');
  if (!Number.isInteger(value) || value < 40 || value > 600)
    throw new HttpError(
      400,
      'Value must be between 40 and 600 mg/dl and be a whole number.',
      'value',
    );
  return { date, slot, value };
}
export function validateCredentials(body = {}, signup = false) {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Please enter your credentials.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (signup && (!name || name.length > 100))
    throw new HttpError(400, 'Please enter a name (1–100 characters).', 'name');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new HttpError(400, 'Please enter a valid email.', 'email');
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  )
    throw new HttpError(
      400,
      'Password must contain at least 8 characters and at most 72 UTF-8 bytes.',
      'password',
    );
  return { name, email, password };
}
export function reportRange(type, date) {
  if (type === 'daily') return { start: date, end: date };
  const first = `${date.slice(0, 7)}-01`;
  if (type === 'month-to-date') return { start: first, end: date };
  if (type === 'monthly') {
    const previous = new Date(`${first}T00:00:00Z`);
    previous.setUTCDate(0);
    const end = previous.toISOString().slice(0, 10);
    if (!validDate(end))
      throw new HttpError(400, 'Previous month is outside the supported date range.');
    return { start: `${end.slice(0, 7)}-01`, end };
  }
  throw new HttpError(400, 'Invalid report type.');
}
export function pagination(query) {
  const read = (v, fallback, max) => {
    if (v === undefined) return fallback;
    if (
      typeof v !== 'string' ||
      !/^[1-9]\d*$/.test(v) ||
      !Number.isSafeInteger(Number(v)) ||
      Number(v) > max
    )
      throw new HttpError(400, 'Invalid pagination parameters.');
    return Number(v);
  };
  return { page: read(query.page, 1, 100000), limit: read(query.limit, 20, 100) };
}
export function assertId(id) {
  if (
    typeof id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  )
    throw new HttpError(404, 'Not found.');
  return id;
}
