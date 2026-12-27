import { HttpError } from '../utils/http-error.js';

// Express 5 query parameters are read-only; parsed values live in req.validated.
export function validate(schema, source = 'body', status = 400) {
  return (req, res, next) => {
    const currentSchema = typeof schema === 'function' ? schema(req.app.locals.today()) : schema;
    const result = currentSchema.safeParse(req[source]);
    if (!result.success) {
      const issue = result.error.issues[0];
      return next(new HttpError(status, issue.message, issue.path[0]));
    }

    req.validated ??= {};
    req.validated[source] = result.data;
    next();
  };
}
