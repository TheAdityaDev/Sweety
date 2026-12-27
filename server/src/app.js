import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import apiRoutes from './routes/index.js';
import { protectApi } from './middlewares/security.js';
import { errorHandler } from './middlewares/error-handler.js';
import { todayInZone } from './utils/dates.js';

export function createApp({ pool, config, cache = null, clock = () => new Date() }) {
  const app = express();
  Object.assign(app.locals, {
    pool,
    config,
    cache,
    today: () => todayInZone(config.timeZone, clock()),
  });

  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      ...(config.cookieSecure
        ? {}
        : {
            strictTransportSecurity: false,
            contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
          }),
    }),
  );
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());

  app.use('/api', protectApi, apiRoutes());
  app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }));

  const clientDir = resolve(import.meta.dirname, '../../client/dist');
  if (existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get(/.*/, (req, res) => res.sendFile(resolve(clientDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
