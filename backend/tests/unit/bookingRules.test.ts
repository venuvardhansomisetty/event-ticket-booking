import { ConflictError, ForbiddenError, ValidationError } from '../../src/errors/AppError';
import {
  calculateTotalPrice,
  ensureCanCancelBooking,
  ensureEventHasNotStarted,
  validateSeatAddition,
  validateTicketCount,
} from '../../src/domain/bookingRules';

describe('bookingRules', () => {
  describe('validateTicketCount', () => {
    it('allows whole numbers between 1 and seatsAvailable inclusive', () => {
      expect(() => validateTicketCount(1, 5)).not.toThrow();
      expect(() => validateTicketCount(5, 5)).not.toThrow();
    });

    it.each([0, -1, 1.5, NaN, Infinity])(
      'rejects invalid ticket count %p with ValidationError',
      (invalidCount) => {
        expect(() => validateTicketCount(invalidCount, 10)).toThrow(ValidationError);
      }
    );

    it('rejects requests exceeding seatsAvailable with ConflictError', () => {
      expect(() => validateTicketCount(6, 5)).toThrow(ConflictError);
      expect(() => validateTicketCount(1, 0)).toThrow(ConflictError);
    });
  });

  describe('validateSeatAddition', () => {
    it('allows whole numbers of at least 1', () => {
      expect(() => validateSeatAddition(1)).not.toThrow();
      expect(() => validateSeatAddition(50)).not.toThrow();
    });

    it.each([0, -5, 2.5, NaN])(
      'rejects invalid seat addition %p with ValidationError',
      (invalidSeats) => {
        expect(() => validateSeatAddition(invalidSeats)).toThrow(ValidationError);
      }
    );
  });

  describe('calculateTotalPrice', () => {
    it('multiplies ticketPrice by tickets and rounds to two decimal places', () => {
      expect(calculateTotalPrice(25, 4)).toBe(100);
      expect(calculateTotalPrice(19.99, 3)).toBe(59.97);
    });

    it('rejects negative ticket prices with ValidationError', () => {
      expect(() => calculateTotalPrice(-1, 2)).toThrow(ValidationError);
    });
  });

  describe('ensureEventHasNotStarted', () => {
    const now = new Date('2026-12-13T10:00:00.000Z');

    it('allows an event scheduled in the future', () => {
      expect(() =>
        ensureEventHasNotStarted('2026-12-13T10:01:00.000Z', now)
      ).not.toThrow();
    });

    it('rejects a past or already-starting event with ConflictError', () => {
      expect(() =>
        ensureEventHasNotStarted('2026-12-13T09:59:59.000Z', now)
      ).toThrow(ConflictError);
      expect(() =>
        ensureEventHasNotStarted('2026-12-13T10:00:00.000Z', now)
      ).toThrow(ConflictError);
    });

    it('rejects an invalid date string with ValidationError', () => {
      expect(() => ensureEventHasNotStarted('not-a-date', now)).toThrow(ValidationError);
    });
  });

  describe('ensureCanCancelBooking', () => {
    const now = new Date('2026-12-13T10:00:00.000Z');
    const futureEvent = '2026-12-14T18:00:00.000Z';

    it('allows the booking owner to cancel a confirmed future booking', () => {
      expect(() =>
        ensureCanCancelBooking({
          bookingUserId: 'user-1',
          requesterUserId: 'user-1',
          status: 'confirmed',
          eventDateTime: futureEvent,
          now,
        })
      ).not.toThrow();
    });

    it('rejects cancellation by another user with ForbiddenError', () => {
      expect(() =>
        ensureCanCancelBooking({
          bookingUserId: 'user-1',
          requesterUserId: 'user-2',
          status: 'confirmed',
          eventDateTime: futureEvent,
          now,
        })
      ).toThrow(ForbiddenError);
    });

    it('rejects cancelling an already cancelled booking with ConflictError', () => {
      expect(() =>
        ensureCanCancelBooking({
          bookingUserId: 'user-1',
          requesterUserId: 'user-1',
          status: 'cancelled',
          eventDateTime: futureEvent,
          now,
        })
      ).toThrow(ConflictError);
    });

    it('rejects cancelling after the event has started with ConflictError', () => {
      expect(() =>
        ensureCanCancelBooking({
          bookingUserId: 'user-1',
          requesterUserId: 'user-1',
          status: 'confirmed',
          eventDateTime: '2026-12-13T09:00:00.000Z',
          now,
        })
      ).toThrow(ConflictError);
    });
  });
});
