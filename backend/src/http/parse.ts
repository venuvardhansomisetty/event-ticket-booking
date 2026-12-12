import { z } from 'zod';
import { ValidationError } from '../errors/AppError';

/**
 * Validates raw request data (shape/types only) with Zod and converts
 * Zod errors into a clean ValidationError (HTTP 400).
 */
export function parseWithSchema<T extends z.ZodTypeAny>(
  schema: T,
  data: unknown
): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const pathPrefix = firstIssue.path.length > 0 ? `${firstIssue.path.join('.')}: ` : '';
    throw new ValidationError(`${pathPrefix}${firstIssue.message}`);
  }
  return result.data;
}
