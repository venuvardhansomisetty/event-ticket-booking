import { NextFunction, Request, Response } from 'express';
import { NotFoundError } from '../errors/AppError';

/**
 * Catches requests that did not match any registered route.
 */
export function notFound(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}
