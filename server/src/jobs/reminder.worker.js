import { Queue, Worker } from 'bullmq';
import { loadConfig } from '../config/env.js';
import { createPool, migrate } from '../config/database.js';
import { todayInZone } from '../utils/dates.js';
const config = loadConfig();
if (!config.redisUrl) throw new Error('REDIS_URL is required for the reminder worker.');
// Use URL components with BullMQ's connection options, including TLS for rediss.
const url = new URL(config.redisUrl);
const connection = {
  host: url.hostname,
  port: Number(url.port || 6379),
  ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
  ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
  db: Number(url.pathname.slice(1) || 0),
  ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
};
const pool = createPool(config);
await migrate(pool);
const queue = new Queue('sweety-reminders', { connection });
queue.on('error', (err) => console.error('Queue error:', err.code || err.name));
const worker = new Worker(
  'sweety-reminders',
  async (job) => {
    const date = todayInZone(config.timeZone);
    const { rows } = await pool.query(
      `SELECT u.id,count(r.id)::int AS total FROM users u LEFT JOIN readings r ON r.user_id=u.id AND r.reading_date=$1 WHERE u.role='patient' GROUP BY u.id HAVING count(r.id)<4`,
      [date],
    );
    // This deliberately logs only a count, not patient identifiers or glucose values.
    console.log(
      `Daily reminder ${date}: ${rows.length} patient account(s) have fewer than four recorded readings.`,
    );
    return { patientCount: rows.length, date };
  },
  { connection: { ...connection, maxRetriesPerRequest: null } },
);
worker.on('error', (err) => console.error('Worker error:', err.code || err.name));
worker.on('failed', (job, err) =>
  console.error('Reminder job failed:', job?.id, err.code || err.name),
);
await queue.upsertJobScheduler(
  'daily-glucose-log',
  { pattern: '0 21 * * *', tz: config.timeZone },
  {
    name: 'daily-reminder',
    data: {},
    opts: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 3000 },
      removeOnComplete: 20,
      removeOnFail: 50,
    },
  },
);
console.log(`Reminder worker ready (21:00 ${config.timeZone}).`);
let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  await worker.close();
  await queue.close();
  await pool.end();
  process.exit(0);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
