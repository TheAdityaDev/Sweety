import pg from 'pg';
import { readFile } from 'node:fs/promises';
export function createPool(config) {
  return new pg.Pool({
    connectionString: config.databaseUrl,
    max: 10,
    connectionTimeoutMillis: 5000,
  });
}
export async function migrate(pool) {
  const sql = await readFile(new URL('../../db/001_initial.sql', import.meta.url), 'utf8');
  await transaction(pool, async (client) => {
    // The API and reminder worker can start against an empty database together.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('sweety:migrate'))");
    await client.query(sql);
  });
}
export async function transaction(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
