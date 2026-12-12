import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { EventController } from '../controllers/EventController';
import { asyncHandler } from '../http/asyncHandler';
import { requireAdmin } from '../middleware/auth';

export function createEventRoutes(
  controller: EventController,
  bookingController: BookingController,
  authenticateMiddleware: RequestHandler
): Router {
  const router = Router();

  // All event endpoints require a logged-in user
  router.use(authenticateMiddleware);

  router.get('/', asyncHandler(controller.listUpcoming));
  // Register /search before /:id so "search" is never matched as an event ID
  router.get('/search', asyncHandler(controller.search));
  router.get('/:id', asyncHandler(controller.getById));

  router.post('/', requireAdmin, asyncHandler(controller.create));
  router.put('/:id', requireAdmin, asyncHandler(controller.update));
  router.delete('/:id', requireAdmin, asyncHandler(controller.remove));

  router.post('/:id/book', asyncHandler(bookingController.book));
  router.post('/:id/add-seats', requireAdmin, asyncHandler(bookingController.addSeats));

  return router;
}
