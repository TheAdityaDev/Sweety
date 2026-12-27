import { loadConfig } from '../src/config/env.js';
import { createPool, migrate } from '../src/config/database.js';
const pool = createPool(loadConfig());
try {
  await migrate(pool);
  console.log('Database migration complete.');
} finally {
  await pool.end();
}
