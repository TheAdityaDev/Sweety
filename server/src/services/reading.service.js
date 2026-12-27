import { randomUUID } from 'node:crypto';
import { transaction } from '../config/database.js';
import { SLOTS, SLOT_ORDER_SQL, READING_FIELDS } from '../constants/readings.js';
import { HttpError } from '../utils/http-error.js';

export async function listReadings(pool, userId, { page, limit, date = null }) {
  const { rows: data } = await pool.query(
    `SELECT ${READING_FIELDS} FROM readings
     WHERE user_id=$1 AND ($2::date IS NULL OR reading_date=$2)
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}, id LIMIT $3 OFFSET $4`,
    [userId, date, limit, (page - 1) * limit],
  );
  const {
    rows: [{ total }],
  } = await pool.query(
    'SELECT count(*)::int AS total FROM readings WHERE user_id=$1 AND ($2::date IS NULL OR reading_date=$2)',
    [userId, date],
  );
  return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

// Shared transaction for create, update and delete. The lock avoids races and
// the report version prevents stale Redis results after a committed write.
async function changeReading({ pool, cache }, userId, action) {
  const { data, oldVersion } = await transaction(pool, async (client) => {
    const {
      rows: [user],
    } = await client.query('SELECT report_version FROM users WHERE id=$1 FOR UPDATE', [userId]);
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    const data = await action(client);
    await client.query('UPDATE users SET report_version=report_version+1 WHERE id=$1', [userId]);
    return { data, oldVersion: user.report_version };
  });
  await cache?.invalidate(userId, oldVersion);
  return data;
}

async function checkSlot(client, userId, { date, slot }, excludedId = null) {
  const { rows } = await client.query(
    'SELECT slot FROM readings WHERE user_id=$1 AND reading_date=$2 AND ($3::uuid IS NULL OR id<>$3)',
    [userId, date, excludedId],
  );
  if (rows.length >= 4) throw new HttpError(409, 'You can add only 4 readings per day.');
  if (rows.some((reading) => reading.slot === slot)) {
    const article = slot === 'morning' ? 'a' : 'an';
    throw new HttpError(
      409,
      `You already have ${article} ${SLOTS[slot]} reading for this date.`,
      'slot',
    );
  }
}

export function createReading(context, userId, reading) {
  return changeReading(context, userId, async (client) => {
    await checkSlot(client, userId, reading);
    const { rows } = await client.query(
      `INSERT INTO readings(id,user_id,reading_date,slot,value) VALUES($1,$2,$3,$4,$5)
       RETURNING ${READING_FIELDS}`,
      [randomUUID(), userId, reading.date, reading.slot, reading.value],
    );
    return rows[0];
  });
}

export function updateReading(context, userId, id, reading) {
  return changeReading(context, userId, async (client) => {
    const found = await client.query('SELECT id FROM readings WHERE id=$1 AND user_id=$2', [
      id,
      userId,
    ]);
    if (!found.rowCount) throw new HttpError(404, 'Reading not found.');
    await checkSlot(client, userId, reading, id);
    const { rows } = await client.query(
      `UPDATE readings SET reading_date=$3,slot=$4,value=$5,updated_at=now()
       WHERE id=$1 AND user_id=$2 RETURNING ${READING_FIELDS}`,
      [id, userId, reading.date, reading.slot, reading.value],
    );
    return rows[0];
  });
}

export function deleteReading(context, userId, id) {
  return changeReading(context, userId, async (client) => {
    const result = await client.query('DELETE FROM readings WHERE id=$1 AND user_id=$2', [
      id,
      userId,
    ]);
    if (!result.rowCount) throw new HttpError(404, 'Reading not found.');
  });
}
