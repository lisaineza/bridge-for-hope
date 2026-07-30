import { HttpError } from '../utils/http-error.js';

// Usage: router.post('/', validate({ body: schema }), handler)
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      for (const key of ['body', 'query', 'params']) {
        const schema = schemas[key];
        if (!schema) continue;
        const result = schema.safeParse(req[key]);
        if (!result.success) {
          const details = result.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message
          }));
          throw HttpError.badRequest('Check the highlighted fields and try again.', details);
        }
        if (key === 'query') {
          req.validatedQuery = result.data;
        } else {
          req[key] = result.data;
        }
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
