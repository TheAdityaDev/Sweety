import { z } from 'zod';
import { SLOTS } from '../constants/readings.js';

const valueError = 'Value must be between 40 and 600 mg/dl and be a whole number.';

export const dateSchema = (today) =>
  z
    .string({
      required_error: 'Please select a valid date.',
      invalid_type_error: 'Please select a valid date.',
    })
    .date('Please select a valid date.')
    .refine((date) => date >= '0001-01-01', 'Please select a valid date.')
    .refine((date) => date <= today, 'Date cannot be in the future.');

export const readingSchema = (today) =>
  z.object({
    date: dateSchema(today),
    slot: z.enum(Object.keys(SLOTS), {
      errorMap: () => ({ message: 'Please select a valid time slot.' }),
    }),
    value: z.preprocess(
      (value) => (value === null || value === '' ? undefined : value),
      z
        .number({ required_error: 'Please enter a glucose value.', invalid_type_error: valueError })
        .int(valueError)
        .min(40, valueError)
        .max(600, valueError),
    ),
  });

const positiveInteger = (fallback, max) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, 'Invalid pagination parameters.')
    .transform(Number)
    .pipe(z.number().int().min(1).max(max))
    .default(String(fallback));

export const readingsQuerySchema = (today) =>
  z.object({
    page: positiveInteger(1, 100000),
    limit: positiveInteger(20, 100),
    date: dateSchema(today).optional(),
  });

export const idSchema = z.object({ id: z.string().uuid('Not found.') });
