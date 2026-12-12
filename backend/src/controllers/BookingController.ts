import { Request, Response } from 'express';
import { z } from 'zod';
import { UnauthorizedError } from '../errors/AppError';
import { parseWithSchema } from '../http/parse';
import { BookingService } from '../services/BookingService';

const bookTicketsSchema = z.object({
  tickets: z
    .number()
    .int('Tickets must be a whole number')
    .min(1, 'Tickets must be at least 1'),
});

const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1'),
});

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const { tickets } = parseWithSchema(bookTicketsSchema, req.body);
    const booking = this.bookingService.bookTickets(
      userId,
      String(req.params.id),
      tickets
    );
    res.status(201).json(booking);
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { seats } = parseWithSchema(addSeatsSchema, req.body);
    const updatedEvent = this.bookingService.addSeats(String(req.params.id), seats);
    res.status(200).json(updatedEvent);
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const bookings = this.bookingService.listUserBookings(userId);
    res.status(200).json(bookings);
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const cancelled = this.bookingService.cancelBooking(userId, String(req.params.id));
    res.status(200).json(cancelled);
  };
}

function requireUserId(req: Request): string {
  if (!req.user?.userId) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.userId;
}
