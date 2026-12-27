import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import { authenticate } from '../middlewares/auth.js';
import { authLimiter } from '../middlewares/security.js';
import { loginSchema, registerSchema } from '../validations/auth.schema.js';

export default function authRoutes() {
  const router = Router();
  const limiter = authLimiter();
  router.post('/register', limiter, validate(registerSchema), controller.register);
  router.post('/login', limiter, validate(loginSchema), controller.login);
  router.get('/me', authenticate, controller.me);
  router.post('/logout', controller.logout);
  return router;
}
