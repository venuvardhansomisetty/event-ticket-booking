import { Booking, BookingStatus, BookingWithEvent } from '../domain/types';

export interface CreateBookingInput {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

/**
 * Persistence contract for bookings.
 * `runInTransaction` lets BookingService execute multi-step seat checks and updates
 * atomically on SQLite while staying fast and testable in memory.
 */
export interface BookingRepository {
  runInTransaction<T>(fn: () => T): T;
  create(input: CreateBookingInput): Booking;
  findById(id: string): Booking | null;
  findByUserId(userId: string): BookingWithEvent[];
  updateStatus(id: string, status: BookingStatus): Booking | null;
}
