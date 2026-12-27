import dotenv from 'dotenv';
import { resolve } from 'node:path';
dotenv.config({ path: resolve(import.meta.dirname, '../../../.env') });
export function loadConfig(env = process.env) {
  const timeZone = env.APP_TIME_ZONE || 'Asia/Kolkata';
  new Intl.DateTimeFormat('en-US', { timeZone }); // fail early on an invalid zone
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy docs/env.example to .env.');
  const jwtSecret = env.JWT_SECRET || '';
  if (jwtSecret.length < 32 || jwtSecret.startsWith('replace_with_'))
    throw new Error('Set a random JWT_SECRET of at least 32 characters.');
  return {
    databaseUrl: env.DATABASE_URL,
    jwtSecret,
    timeZone,
    port: Number(env.PORT || 4000),
    redisUrl: env.REDIS_URL || '',
    cookieSecure: env.COOKIE_SECURE === 'true',
    appOrigin: env.APP_ORIGIN || '',
    trustProxy: env.TRUST_PROXY === 'true',
    production: env.NODE_ENV === 'production',
  };
}
