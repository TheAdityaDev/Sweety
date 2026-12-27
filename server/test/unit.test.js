import test from 'node:test';
import assert from 'node:assert/strict';
import { ZodError } from 'zod';
import { readingSchema, readingsQuerySchema } from '../src/validations/reading.schema.js';
import { loginSchema, registerSchema } from '../src/validations/auth.schema.js';
import { validDate, reportRange, todayInZone } from '../src/utils/dates.js';
const validateReading = (body, today) => readingSchema(today).parse(body);
const validateCredentials = (body, signup) => (signup ? registerSchema : loginSchema).parse(body);
const pagination = (query) => readingsQuerySchema('2026-10-15').parse(query);
const today = '2026-10-15';
const reading = { date: today, slot: 'after_lunch', value: 120 };
test('valid integer readings include both bounds', () => {
  for (const value of [40, 600, 120])
    assert.equal(validateReading({ ...reading, value }, today).value, value);
});
test('reject missing, non-integer, out-of-range and string values', () => {
  for (const value of [undefined, null, ''])
    assert.throws(
      () => validateReading({ ...reading, value }, today),
      /Please enter a glucose value/,
    );
  for (const value of [39, 601, 100.5, '120', NaN, true])
    assert.throws(
      () => validateReading({ ...reading, value }, today),
      /Value must be between 40 and 600/,
    );
});
test('date validation rejects impossible or future dates', () => {
  assert.equal(validDate('2024-02-29'), true);
  assert.equal(validDate('2026-02-29'), false);
  for (const date of ['2026-10-16', '2026-02-30', '2026-1-01', '0000-01-01'])
    assert.throws(() => validateReading({ ...reading, date }, today), ZodError);
});
test('slot validation rejects unknown names and prototype keys', () => {
  for (const slot of ['evening', 'constructor', '__proto__', null])
    assert.throws(() => validateReading({ ...reading, slot }, today), /valid time slot/);
});
test('all report date boundaries match assignment examples', () => {
  assert.deepEqual(reportRange('daily', today), { start: today, end: today });
  assert.deepEqual(reportRange('month-to-date', today), { start: '2026-10-01', end: today });
  assert.deepEqual(reportRange('monthly', today), { start: '2026-09-01', end: '2026-09-30' });
  assert.deepEqual(reportRange('monthly', '2026-01-05'), {
    start: '2025-12-01',
    end: '2025-12-31',
  });
  assert.deepEqual(reportRange('monthly', '2024-03-10'), {
    start: '2024-02-01',
    end: '2024-02-29',
  });
});
test('today is calculated in configured timezone', () => {
  const now = new Date('2026-10-14T20:00:00Z');
  assert.equal(todayInZone('Asia/Kolkata', now), '2026-10-15');
  assert.equal(todayInZone('UTC', now), '2026-10-14');
});
test('pagination bounds, defaults and invalid queries', () => {
  assert.deepEqual(pagination({}), { page: 1, limit: 20 });
  assert.deepEqual(pagination({ page: '2', limit: '10' }), { page: 2, limit: 10 });
  for (const query of [{ page: '0' }, { limit: '101' }, { page: '1.5' }, { limit: ['2'] }])
    assert.throws(() => pagination(query), ZodError);
});
test('email normalization and bcrypt byte limit', () => {
  assert.equal(
    validateCredentials(
      { name: ' Demo ', email: ' USER@EXAMPLE.COM ', password: 'TestPass123!' },
      true,
    ).email,
    'user@example.com',
  );
  assert.throws(
    () => validateCredentials({ email: 'x@y.com', password: 'é'.repeat(37) }),
    ZodError,
  );
});
