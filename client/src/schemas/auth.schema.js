import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email.'),
  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      'Password must be at most 72 UTF-8 bytes.',
    ),
});

export const registerSchema = loginSchema.extend({
  name: z.string().trim().min(1, 'Please enter your name.').max(100),
});
