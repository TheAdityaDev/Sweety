import { reportRange } from '../utils/dates.js';
import { READING_FIELDS, SLOT_ORDER_SQL } from '../constants/readings.js';
import { HttpError } from '../utils/http-error.js';

function summarize(readings) {
  if (!readings.length) return { highest: null, lowest: null, average: null, count: 0 };
  const values = readings.map((reading) => reading.value);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round(average * 10) / 10,
    count: values.length,
  };
}

export async function getReport({ pool, cache }, userId, type, date) {
  const { start, end } = reportRange(type, date);
  const {
    rows: [user],
  } = await pool.query('SELECT report_version FROM users WHERE id=$1', [userId]);
  if (!user) throw new HttpError(404, 'Patient not found.');

  const cacheField = `${type}:${date}`;
  const cached = await cache?.get(userId, user.report_version, cacheField);
  if (cached) return cached;

  const { rows: readings } = await pool.query(
    `SELECT ${READING_FIELDS} FROM readings
     WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date, ${SLOT_ORDER_SQL}`,
    [userId, start, end],
  );
  const report = { type, start, end, summary: summarize(readings), readings };
  await cache?.set(userId, user.report_version, cacheField, report);
  return report;
}
