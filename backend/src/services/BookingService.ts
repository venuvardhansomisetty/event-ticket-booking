import crypto from 'crypto';
import {
  calculateTotalPrice,
  ensureCanCancelBooking,
  ensureEventHasNotStarted,
  validateSeatAddition,
  validateTicketCount,
} from '../domain/bookingRules';
import { Booking, BookingWithEvent, Event } from '../domain/types';
import { ConflictError, NotFoundError } from '../errors/AppError';
import { BookingRepository } from '../repositories/BookingRepository';
import { EventRepository } from '../repositories/EventRepository';

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository,
    // Inject clock so booking timestamps and past-event checks are deterministic in tests
    private readonly now: () => Date = () => new Date()
  ) {}

  bookTickets(userId: string, eventId: string, tickets: number): Booking {
    const currentNow = this.now();
    const nowIso = currentNow.toISOString();

    return this.bookingRepository.runInTransaction(() => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      ensureEventHasNotStarted(event.dateTime, currentNow);
      validateTicketCount(tickets, event.seatsAvailable);

      const updatedEvent = this.eventRepository.adjustSeats(eventId, -tickets, nowIso);
      if (!updatedEvent) {
        throw new ConflictError('Not enough seats available for this event');
      }

      const totalPrice = calculateTotalPrice(event.ticketPrice, tickets);

      return this.bookingRepository.create({
        id: crypto.randomUUID(),
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: nowIso,
        status: 'confirmed',
      });
    });
  }

  addSeats(eventId: string, seats: number): Event {
    validateSeatAddition(seats);
    const nowIso = this.now().toISOString();

    return this.bookingRepository.runInTransaction(() => {
      const existing = this.eventRepository.findById(eventId);
      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      const updated = this.eventRepository.adjustSeats(eventId, seats, nowIso);
      if (!updated) {
        throw new NotFoundError('Event not found');
      }
      return updated;
    });
  }

  listUserBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepository.findByUserId(userId);
  }

  cancelBooking(userId: string, bookingId: string): Booking {
    const currentNow = this.now();
    const nowIso = currentNow.toISOString();

    return this.bookingRepository.runInTransaction(() => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      ensureCanCancelBooking({
        bookingUserId: booking.userId,
        requesterUserId: userId,
        status: booking.status,
        eventDateTime: event.dateTime,
        now: currentNow,
      });

      const cancelled = this.bookingRepository.updateStatus(bookingId, 'cancelled');
      if (!cancelled) {
        throw new NotFoundError('Booking not found');
      }

      // Return the cancelled tickets back to the event's available seat pool
      this.eventRepository.adjustSeats(event.id, booking.tickets, nowIso);

      return cancelled;
    });
  }
}
