import crypto from 'crypto';
import { Event } from '../domain/types';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError';
import { EventRepository, EventSearchFilters } from '../repositories/EventRepository';

export interface CreateEventServiceInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventServiceInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export class EventService {
  constructor(
    private readonly eventRepository: EventRepository,
    // Inject clock so upcoming-event checks are deterministic in unit tests
    private readonly now: () => Date = () => new Date()
  ) {}

  createEvent(input: CreateEventServiceInput): Event {
    const code = normalizeRequiredCode(input.code);
    const name = normalizeRequiredText(input.name, 'Event name');
    const venue = normalizeRequiredText(input.venue, 'Venue');
    const category = normalizeRequiredText(input.category, 'Category');
    const dateTime = normalizeValidIsoDate(input.dateTime, 'Event dateTime');
    validateTicketPrice(input.ticketPrice);
    validateSeatsAvailable(input.seatsAvailable);

    if (this.eventRepository.findByCode(code)) {
      throw new ConflictError(`Event code "${code}" already exists`);
    }

    const timestamp = this.now().toISOString();
    return this.eventRepository.create({
      id: crypto.randomUUID(),
      code,
      name,
      venue,
      category,
      dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  listUpcomingEvents(): Event[] {
    return this.eventRepository.findUpcoming(this.now().toISOString());
  }

  getEventById(id: string): Event {
    const event = this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  searchEvents(filters: EventSearchFilters): Event[] {
    const normalized: EventSearchFilters = { ...filters };

    if (normalized.fromDate !== undefined) {
      normalized.fromDate = normalizeValidIsoDate(normalized.fromDate, 'fromDate');
    }
    if (normalized.toDate !== undefined) {
      normalized.toDate = normalizeValidIsoDate(normalized.toDate, 'toDate');
    }
    if (
      normalized.fromDate &&
      normalized.toDate &&
      new Date(normalized.fromDate).getTime() > new Date(normalized.toDate).getTime()
    ) {
      throw new ValidationError('fromDate cannot be after toDate');
    }
    if (
      normalized.minPrice !== undefined &&
      normalized.maxPrice !== undefined &&
      normalized.minPrice > normalized.maxPrice
    ) {
      throw new ValidationError('minPrice cannot be greater than maxPrice');
    }

    return this.eventRepository.search(normalized);
  }

  updateEvent(id: string, input: UpdateEventServiceInput): Event {
    const existing = this.getEventById(id);

    const code = input.code !== undefined ? normalizeRequiredCode(input.code) : undefined;
    if (code && code !== existing.code) {
      const conflict = this.eventRepository.findByCode(code);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`Event code "${code}" already exists`);
      }
    }

    const name =
      input.name !== undefined ? normalizeRequiredText(input.name, 'Event name') : undefined;
    const venue =
      input.venue !== undefined ? normalizeRequiredText(input.venue, 'Venue') : undefined;
    const category =
      input.category !== undefined
        ? normalizeRequiredText(input.category, 'Category')
        : undefined;
    const dateTime =
      input.dateTime !== undefined
        ? normalizeValidIsoDate(input.dateTime, 'Event dateTime')
        : undefined;

    if (input.ticketPrice !== undefined) {
      validateTicketPrice(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      validateSeatsAvailable(input.seatsAvailable);
    }

    const updated = this.eventRepository.update(id, {
      code,
      name,
      venue,
      category,
      dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      updatedAt: this.now().toISOString(),
    });

    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}

function normalizeRequiredCode(value: string): string {
  const normalized = value.trim().toUpperCase();
  if (!normalized) {
    throw new ValidationError('Event code is required');
  }
  return normalized;
}

function normalizeRequiredText(value: string, label: string): string {
  const normalized = value.trim();
  if (!normalized) {
    throw new ValidationError(`${label} is required`);
  }
  return normalized;
}

function normalizeValidIsoDate(value: string, label: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${label} must be a valid date`);
  }
  // Store UTC ISO-8601 strings so chronological sorting and SQLite string filtering match
  return parsed.toISOString();
}

function validateTicketPrice(price: number): void {
  if (!Number.isFinite(price) || price < 0) {
    throw new ValidationError('Ticket price must be 0 or greater');
  }
}

function validateSeatsAvailable(seats: number): void {
  if (!Number.isInteger(seats) || seats < 0) {
    throw new ValidationError('Seats available must be a whole number of at least 0');
  }
}
