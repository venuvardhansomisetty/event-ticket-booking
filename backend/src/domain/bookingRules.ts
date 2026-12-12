import { BookingStatus } from './types';
import { ConflictError, ForbiddenError, ValidationError } from '../errors/AppError';

const CENTS_PER_UNIT = 100;

/**
 * Shared guard for whole-number quantities (tickets requested, seats added)
 * so every quantity rule enforces the same boundary consistently.
 */
function requirePositiveWholeNumber(value: number, fieldLabel: string): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldLabel} must be a whole number of at least 1`);
  }
}

export function validateTicketCount(tickets: number, seatsAvailable: number): void {
  requirePositiveWholeNumber(tickets, 'Tickets');

  // Reject with 409 Conflict because the request shape is valid, but current seat stock is too low
  if (tickets > seatsAvailable) {
    throw new ConflictError(`Only ${seatsAvailable} seat(s) available for this event`);
  }
}

export function validateSeatAddition(seats: number): void {
  requirePositiveWholeNumber(seats, 'Seats to add');
}

export function calculateTotalPrice(ticketPrice: number, tickets: number): number {
  if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
    throw new ValidationError('Ticket price cannot be negative');
  }

  // Round to 2 decimals to prevent binary floating-point drift (e.g. 19.99 * 3)
  return Math.round(ticketPrice * tickets * CENTS_PER_UNIT) / CENTS_PER_UNIT;
}

export function ensureEventHasNotStarted(
  eventDateTime: string,
  now: Date = new Date()
): void {
  const parsedDate = new Date(eventDateTime);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new ValidationError('Event dateTime is invalid');
  }

  if (parsedDate.getTime() <= now.getTime()) {
    throw new ConflictError('Event has already started or passed');
  }
}

export interface CancelBookingInput {
  bookingUserId: string;
  requesterUserId: string;
  status: BookingStatus;
  eventDateTime: string;
  now?: Date;
}

export function ensureCanCancelBooking(input: CancelBookingInput): void {
  if (input.bookingUserId !== input.requesterUserId) {
    throw new ForbiddenError('You can only cancel your own bookings');
  }

  if (input.status === 'cancelled') {
    throw new ConflictError('Booking is already cancelled');
  }

  ensureEventHasNotStarted(input.eventDateTime, input.now);
}
