import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/errors/AppError';
import { BookingService } from '../../src/services/BookingService';
import { FakeBookingRepository } from '../helpers/FakeBookingRepository';
import { FakeEventRepository } from '../helpers/FakeEventRepository';

describe('BookingService', () => {
  let now = new Date('2026-12-13T10:00:00.000Z');

  function createSut() {
    now = new Date('2026-12-13T10:00:00.000Z');
    const eventRepo = new FakeEventRepository();
    const bookingRepo = new FakeBookingRepository(eventRepo);
    const service = new BookingService(bookingRepo, eventRepo, () => now);

    const upcomingEvent = eventRepo.create({
      id: 'evt-1',
      code: 'CONF-1',
      name: 'Craft Conf',
      venue: 'City Hall',
      category: 'conference',
      dateTime: '2026-12-20T09:00:00.000Z',
      ticketPrice: 19.99,
      seatsAvailable: 10,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    const pastEvent = eventRepo.create({
      id: 'evt-past',
      code: 'PAST-1',
      name: 'Past Gig',
      venue: 'Old Club',
      category: 'concert',
      dateTime: '2026-12-10T18:00:00.000Z',
      ticketPrice: 30,
      seatsAvailable: 10,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    return { eventRepo, bookingRepo, service, upcomingEvent, pastEvent };
  }

  describe('bookTickets', () => {
    it('creates a confirmed booking, calculates totalPrice, and reduces seatsAvailable', () => {
      const { service, eventRepo, upcomingEvent } = createSut();

      const booking = service.bookTickets('user-1', upcomingEvent.id, 3);

      expect(booking.userId).toBe('user-1');
      expect(booking.eventId).toBe(upcomingEvent.id);
      expect(booking.tickets).toBe(3);
      expect(booking.totalPrice).toBe(59.97);
      expect(booking.status).toBe('confirmed');
      expect(booking.bookedAt).toBe(now.toISOString());
      expect(eventRepo.findById(upcomingEvent.id)?.seatsAvailable).toBe(7);
    });

    it('rejects invalid ticket counts without changing seatsAvailable', () => {
      const { service, eventRepo, upcomingEvent } = createSut();

      expect(() => service.bookTickets('user-1', upcomingEvent.id, 0)).toThrow(
        ValidationError
      );
      expect(() => service.bookTickets('user-1', upcomingEvent.id, 1.5)).toThrow(
        ValidationError
      );
      expect(() => service.bookTickets('user-1', upcomingEvent.id, 11)).toThrow(
        ConflictError
      );
      expect(eventRepo.findById(upcomingEvent.id)?.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event without changing seatsAvailable', () => {
      const { service, eventRepo, pastEvent } = createSut();

      expect(() => service.bookTickets('user-1', pastEvent.id, 2)).toThrow(ConflictError);
      expect(eventRepo.findById(pastEvent.id)?.seatsAvailable).toBe(10);
    });

    it('throws NotFoundError when event does not exist', () => {
      const { service } = createSut();
      expect(() => service.bookTickets('user-1', 'missing-evt', 1)).toThrow(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('adds seats to an existing event', () => {
      const { service, upcomingEvent } = createSut();

      const updated = service.addSeats(upcomingEvent.id, 50);

      expect(updated.seatsAvailable).toBe(60);
    });

    it('rejects non-positive or non-integer seats and missing events', () => {
      const { service, upcomingEvent } = createSut();

      expect(() => service.addSeats(upcomingEvent.id, 0)).toThrow(ValidationError);
      expect(() => service.addSeats(upcomingEvent.id, 2.5)).toThrow(ValidationError);
      expect(() => service.addSeats('missing-evt', 10)).toThrow(NotFoundError);
    });
  });

  describe('listUserBookings', () => {
    it('returns only bookings belonging to the requested user with event details', () => {
      const { service, upcomingEvent } = createSut();

      service.bookTickets('user-1', upcomingEvent.id, 2);
      service.bookTickets('user-2', upcomingEvent.id, 1);

      const user1Bookings = service.listUserBookings('user-1');
      expect(user1Bookings).toHaveLength(1);
      expect(user1Bookings[0].tickets).toBe(2);
      expect(user1Bookings[0].eventCode).toBe('CONF-1');
      expect(user1Bookings[0].eventName).toBe('Craft Conf');
    });
  });

  describe('cancelBooking', () => {
    it('marks booking cancelled and returns tickets to seatsAvailable', () => {
      const { service, eventRepo, upcomingEvent } = createSut();
      const booking = service.bookTickets('user-1', upcomingEvent.id, 4);
      expect(eventRepo.findById(upcomingEvent.id)?.seatsAvailable).toBe(6);

      const cancelled = service.cancelBooking('user-1', booking.id);

      expect(cancelled.status).toBe('cancelled');
      expect(eventRepo.findById(upcomingEvent.id)?.seatsAvailable).toBe(10);
    });

    it('rejects cancelling another user booking with ForbiddenError', () => {
      const { service, upcomingEvent } = createSut();
      const booking = service.bookTickets('user-1', upcomingEvent.id, 2);

      expect(() => service.cancelBooking('user-2', booking.id)).toThrow(ForbiddenError);
    });

    it('rejects cancelling the same booking twice with ConflictError', () => {
      const { service, upcomingEvent } = createSut();
      const booking = service.bookTickets('user-1', upcomingEvent.id, 2);
      service.cancelBooking('user-1', booking.id);

      expect(() => service.cancelBooking('user-1', booking.id)).toThrow(ConflictError);
    });

    it('rejects cancelling after the event has started', () => {
      const { service, upcomingEvent } = createSut();
      const booking = service.bookTickets('user-1', upcomingEvent.id, 2);

      // Advance clock past event start time
      now = new Date('2026-12-20T09:05:00.000Z');
      expect(() => service.cancelBooking('user-1', booking.id)).toThrow(ConflictError);
    });

    it('throws NotFoundError when booking does not exist', () => {
      const { service } = createSut();
      expect(() => service.cancelBooking('user-1', 'missing-booking')).toThrow(
        NotFoundError
      );
    });
  });
});
