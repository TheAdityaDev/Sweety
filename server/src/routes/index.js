import { Router } from 'express';
import authRoutes from './auth.routes.js';
import readingRoutes from './reading.routes.js';
import reportRoutes from './report.routes.js';
import doctorRoutes from './doctor.routes.js';

export default function apiRoutes() {
  const router = Router();
  router.get('/health', async (req, res) => {
    await req.app.locals.pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  router.use('/auth', authRoutes());
  router.use('/readings', readingRoutes);
  router.use('/reports', reportRoutes);
  router.use('/doctor', doctorRoutes);
  return router;
}
