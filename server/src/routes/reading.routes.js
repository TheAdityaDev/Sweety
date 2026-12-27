import { Router } from 'express';
import * as controller from '../controllers/reading.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idSchema, readingSchema, readingsQuerySchema } from '../validations/reading.schema.js';

const router = Router();
router.use(authenticate, requireRole('patient'));
router.get('/', validate(readingsQuerySchema, 'query'), controller.list);
router.post('/', validate(readingSchema), controller.create);
router.put('/:id', validate(idSchema, 'params', 404), validate(readingSchema), controller.update);
router.delete('/:id', validate(idSchema, 'params', 404), controller.remove);

export default router;
