import { ApiError } from '../utils/ApiError.js';

/**
 * Zod validation middleware.
 * Never trust the client: parsed (and coerced) data replaces the raw input.
 *
 * Usage: router.post('/', validate(createOrderSchema), controller)
 *        router.get('/', validate(listOrdersSchema, 'query'), controller)
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    return next(ApiError.badRequest('Validation failed', errors));
  }

  if (source === 'query') {
    // Express 5 exposes req.query as a getter; keep a validated copy instead.
    Object.defineProperty(req, 'validatedQuery', {
      value: result.data,
      writable: true,
      configurable: true,
    });
  } else {
    req[source] = result.data;
  }

  return next();
};

export default validate;
