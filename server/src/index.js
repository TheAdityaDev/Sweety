import { loadConfig } from './config/env.js';
import { createPool, migrate } from './config/database.js';
import { createCache } from './config/cache.js';
import { createApp } from './app.js';
const config = loadConfig();
const pool = createPool(config);
pool.on('error', (error) => console.error('Database connection error:', error.code || error.name));
await migrate(pool);
const cache = createCache(config.redisUrl);
const server = createApp({ pool, config, cache }).listen(config.port, '0.0.0.0', () =>
  console.log(`Sweety API listening on port ${config.port}`),
);
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  server.close(async () => {
    cache?.close();
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
