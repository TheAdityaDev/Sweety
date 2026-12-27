import { HttpError } from '../utils/http-error.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res
      .status(error.status)
      .json({ message: error.message, ...(error.field ? { field: error.field } : {}) });
  }
  if (error.type === 'entity.parse.failed')
    return res.status(400).json({ message: 'Invalid JSON body.' });
  if (error.type === 'entity.too.large')
    return res.status(413).json({ message: 'Request body is too large.' });
  if (error.code === '23505')
    return res
      .status(409)
      .json({ message: 'This slot is already recorded for the selected date.', field: 'slot' });

  console.error('API error:', error.code || error.name);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
