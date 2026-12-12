import { Event } from '../domain/types';

export interface CreateEventInput {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateEventInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
  updatedAt: string;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  code?: string;
  venue?: string;
  category?: string;
  fromDate?: string;
  toDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Persistence contract for events.
 * EventService depends on this interface instead of SQLite directly.
 */
export interface EventRepository {
  create(input: CreateEventInput): Event;
  findById(id: string): Event | null;
  findByCode(code: string): Event | null;
  findUpcoming(nowIso: string): Event[];
  search(filters: EventSearchFilters): Event[];
  update(id: string, input: UpdateEventInput): Event | null;
  adjustSeats(id: string, delta: number, updatedAt: string): Event | null;
  delete(id: string): boolean;
}
