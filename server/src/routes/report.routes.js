import { Router } from 'express';
import { report } from '../controllers/report.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { reportParamsSchema, reportQuerySchema } from '../validations/report.schema.js';

const router = Router();
router.use(authenticate, requireRole('patient'));
router.get(
  '/:type',
  validate(reportParamsSchema, 'params'),
  validate(reportQuerySchema, 'query'),
  report,
);

export default router;
