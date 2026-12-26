import Redis from 'ioredis';
export function createCache(url) {
  if (!url) return null;
  const redis = new Redis(url, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 0,
    connectTimeout: 1000,
    retryStrategy: (attempt) => Math.min(attempt * 500, 5000),
  });
  redis.on('error', () => {}); // optional cache must not crash the API
  redis.connect().catch(() => {});
  const key = (id, version) => `sweety:reports:${id}:${version}`;
  return {
    async get(id, version, field) {
      try {
        const value = await redis.hget(key(id, version), field);
        return value ? JSON.parse(value) : null;
      } catch {
        return null;
      }
    },
    async set(id, version, field, data) {
      try {
        await redis
          .multi()
          .hset(key(id, version), field, JSON.stringify(data))
          .expire(key(id, version), 300)
          .exec();
      } catch {
        /* database remains authoritative */
      }
    },
    async invalidate(id, previousVersion) {
      try {
        await redis.unlink(key(id, previousVersion));
      } catch {
        /* stale version cannot be read */
      }
    },
    close() {
      redis.disconnect();
    },
  };
}
