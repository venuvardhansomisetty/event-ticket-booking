import { Booking, BookingStatus, BookingWithEvent } from '../../src/domain/types';
import {
  BookingRepository,
  CreateBookingInput,
} from '../../src/repositories/BookingRepository';
import { FakeEventRepository } from './FakeEventRepository';

/**
 * In-memory fake BookingRepository for fast unit tests in BookingService.
 */
export class FakeBookingRepository implements BookingRepository {
  private readonly bookings = new Map<string, Booking>();

  constructor(private readonly eventRepo: FakeEventRepository) {}

  runInTransaction<T>(fn: () => T): T {
    return fn();
  }

  create(input: CreateBookingInput): Booking {
    const booking: Booking = { ...input };
    this.bookings.set(booking.id, booking);
    return { ...booking };
  }

  findById(id: string): Booking | null {
    const booking = this.bookings.get(id);
    return booking ? { ...booking } : null;
  }

  findByUserId(userId: string): BookingWithEvent[] {
    return Array.from(this.bookings.values())
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.localeCompare(a.bookedAt))
      .map((b) => {
        const event = this.eventRepo.findById(b.eventId);
        return {
          ...b,
          eventCode: event?.code ?? 'UNKNOWN',
          eventName: event?.name ?? 'Unknown Event',
          venue: event?.venue ?? '',
          category: event?.category ?? '',
          eventDateTime: event?.dateTime ?? '',
        };
      });
  }

  updateStatus(id: string, status: BookingStatus): Booking | null {
    const existing = this.bookings.get(id);
    if (!existing) {
      return null;
    }
    const updated: Booking = { ...existing, status };
    this.bookings.set(id, updated);
    return { ...updated };
  }
}
