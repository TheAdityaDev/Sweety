import { loadConfig } from '../src/config.js';
import { createPool, migrate } from '../src/db.js';
const pool = createPool(loadConfig());
try {
  await migrate(pool);
  console.log('Database migration complete.');
} finally {
  await pool.end();
}
