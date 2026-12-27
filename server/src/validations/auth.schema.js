import { z } from 'zod';

const email = z
  .string({ required_error: 'Please enter an email.' })
  .trim()
  .toLowerCase()
  .max(254)
  .email('Please enter a valid email.');

const password = z
  .string({ required_error: 'Please enter a password.' })
  .min(8, 'Password must contain at least 8 characters.')
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 72,
    'Password must be at most 72 UTF-8 bytes.',
  );

export const loginSchema = z.object({ email, password });
export const registerSchema = loginSchema.extend({
  name: z.string({ required_error: 'Please enter your name.' }).trim().min(1).max(100),
});
