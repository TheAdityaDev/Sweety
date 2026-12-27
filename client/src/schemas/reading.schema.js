import { z } from 'zod';
import { slots } from '../constants/readings.js';

const valueError = 'Value must be between 40 and 600 mg/dl and be a whole number.';

export const readingSchema = (today) =>
  z.object({
    date: z
      .string()
      .date('Please select a valid date.')
      .refine((date) => date >= '0001-01-01', 'Please select a valid date.')
      .refine((date) => date <= today, 'Date cannot be in the future.'),
    slot: z.enum(slots.map((slot) => slot.id)),
    value: z
      .string()
      .trim()
      .min(1, 'Please enter a glucose value.')
      .regex(/^\d+$/, valueError)
      .transform(Number)
      .pipe(z.number().int(valueError).min(40, valueError).max(600, valueError)),
  });
