import { ERROR_CODES } from '@omar/shared';
import { ApiError } from '../utils/ApiError.js';

export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body ?? {},
      query: req.query ?? {},
      params: req.params ?? {},
    });
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path: issue.path.filter((part) => part !== 'body' && part !== 'query' && part !== 'params').join('.'),
        message: issue.message,
      }));
      next(new ApiError(400, 'Validation failed', ERROR_CODES.VALIDATION_ERROR, errors));
      return;
    }
    req.validated = result.data;
    next();
  };
}
