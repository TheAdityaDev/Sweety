import { HttpError } from './http-error.js';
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
