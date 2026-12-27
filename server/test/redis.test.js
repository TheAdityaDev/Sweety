import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { createCache } from '../src/config/cache.js';
import '../src/config/env.js';
const url = process.env.TEST_REDIS_URL;
test(
  'real Redis report cache supports read, write, versioning and invalidation',
  { skip: !url && 'Set TEST_REDIS_URL to run real Redis tests.' },
  async (t) => {
    const cache = createCache(url);
    const id = randomUUID();
    const report = { summary: { count: 1, average: 122.5 } };
    t.after(async () => {
      await cache.invalidate(id, 0);
      await cache.invalidate(id, 1);
      cache.close();
    });
    let found = null;
    // Cache startup is non-blocking by design; wait briefly for the connection.
    for (let i = 0; i < 30 && !found; i++) {
      await cache.set(id, 0, 'daily:2026-10-15', report);
      found = await cache.get(id, 0, 'daily:2026-10-15');
      if (!found) await delay(100);
    }
    assert.deepEqual(found, report);
    assert.equal(await cache.get(id, 1, 'daily:2026-10-15'), null);
    await cache.invalidate(id, 0);
    assert.equal(await cache.get(id, 0, 'daily:2026-10-15'), null);
  },
);
