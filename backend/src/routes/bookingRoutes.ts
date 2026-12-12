import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { asyncHandler } from '../http/asyncHandler';

export function createBookingRoutes(
  controller: BookingController,
  authenticateMiddleware: RequestHandler
): Router {
  const router = Router();

  router.use(authenticateMiddleware);

  router.get('/me', asyncHandler(controller.listMine));
  router.post('/:id/cancel', asyncHandler(controller.cancel));

  return router;
}
