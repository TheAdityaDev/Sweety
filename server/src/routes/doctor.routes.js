import { Router } from 'express';
import { patients, patientReport } from '../controllers/doctor.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { doctorReportParamsSchema, reportQuerySchema } from '../validations/report.schema.js';

const router = Router();
router.use(authenticate, requireRole('doctor'));
router.get('/patients', patients);
router.get(
  '/patients/:id/reports/:type',
  validate(doctorReportParamsSchema, 'params'),
  validate(reportQuerySchema, 'query'),
  patientReport,
);

export default router;
