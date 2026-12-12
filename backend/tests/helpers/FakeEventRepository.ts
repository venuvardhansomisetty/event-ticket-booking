import { Event } from '../../src/domain/types';
import {
  CreateEventInput,
  EventRepository,
  EventSearchFilters,
  UpdateEventInput,
} from '../../src/repositories/EventRepository';

/**
 * In-memory fake EventRepository for fast unit tests in EventService and BookingService.
 */
export class FakeEventRepository implements EventRepository {
  private readonly events = new Map<string, Event>();

  create(input: CreateEventInput): Event {
    const event: Event = { ...input };
    this.events.set(event.id, event);
    return { ...event };
  }

  findById(id: string): Event | null {
    const event = this.events.get(id);
    return event ? { ...event } : null;
  }

  findByCode(code: string): Event | null {
    const normalized = code.trim().toUpperCase();
    for (const event of this.events.values()) {
      if (event.code === normalized) {
        return { ...event };
      }
    }
    return null;
  }

  findUpcoming(nowIso: string): Event[] {
    const nowMs = new Date(nowIso).getTime();
    return Array.from(this.events.values())
      .filter((e) => new Date(e.dateTime).getTime() > nowMs)
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
      .map((e) => ({ ...e }));
  }

  search(filters: EventSearchFilters): Event[] {
    return Array.from(this.events.values())
      .filter((event) => matchesFilters(event, filters))
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
      .map((e) => ({ ...e }));
  }

  update(id: string, input: UpdateEventInput): Event | null {
    const existing = this.events.get(id);
    if (!existing) {
      return null;
    }

    const updated: Event = {
      ...existing,
      code: input.code ?? existing.code,
      name: input.name ?? existing.name,
      venue: input.venue ?? existing.venue,
      category: input.category ?? existing.category,
      dateTime: input.dateTime ?? existing.dateTime,
      ticketPrice: input.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: input.seatsAvailable ?? existing.seatsAvailable,
      updatedAt: input.updatedAt,
    };

    this.events.set(id, updated);
    return { ...updated };
  }

  adjustSeats(id: string, delta: number, updatedAt: string): Event | null {
    const existing = this.events.get(id);
    if (!existing) {
      return null;
    }

    const nextSeats = existing.seatsAvailable + delta;
    if (nextSeats < 0) {
      return null;
    }

    const updated: Event = {
      ...existing,
      seatsAvailable: nextSeats,
      updatedAt,
    };
    this.events.set(id, updated);
    return { ...updated };
  }

  delete(id: string): boolean {
    return this.events.delete(id);
  }
}

function matchesFilters(event: Event, filters: EventSearchFilters): boolean {
  if (filters.q) {
    const needle = filters.q.trim().toLowerCase();
    const hay = `${event.name} ${event.code} ${event.venue} ${event.category}`.toLowerCase();
    if (!hay.includes(needle)) return false;
  }
  if (filters.name && !event.name.toLowerCase().includes(filters.name.trim().toLowerCase())) {
    return false;
  }
  if (filters.code && !event.code.toLowerCase().includes(filters.code.trim().toLowerCase())) {
    return false;
  }
  if (filters.venue && !event.venue.toLowerCase().includes(filters.venue.trim().toLowerCase())) {
    return false;
  }
  if (
    filters.category &&
    event.category.toLowerCase() !== filters.category.trim().toLowerCase()
  ) {
    return false;
  }
  const eventMs = new Date(event.dateTime).getTime();
  if (filters.fromDate && eventMs < new Date(filters.fromDate).getTime()) {
    return false;
  }
  if (filters.toDate && eventMs > new Date(filters.toDate).getTime()) {
    return false;
  }
  if (filters.minPrice !== undefined && event.ticketPrice < filters.minPrice) {
    return false;
  }
  if (filters.maxPrice !== undefined && event.ticketPrice > filters.maxPrice) {
    return false;
  }
  return true;
}
