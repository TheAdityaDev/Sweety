import { z } from 'zod';
import { dateSchema, idSchema } from './reading.schema.js';

export const reportParamsSchema = z.object({
  type: z.enum(['daily', 'month-to-date', 'monthly'], {
    errorMap: () => ({ message: 'Invalid report type.' }),
  }),
});

export const doctorReportParamsSchema = idSchema.merge(reportParamsSchema);
export const reportQuerySchema = (today) => z.object({ date: dateSchema(today).default(today) });
