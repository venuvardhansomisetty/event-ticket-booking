import { SqliteDatabase } from '../db/database';
import { isUniqueConstraintError } from '../db/sqliteErrors';
import { Event } from '../domain/types';
import { ConflictError } from '../errors/AppError';
import {
  CreateEventInput,
  EventRepository,
  EventSearchFilters,
  UpdateEventInput,
} from './EventRepository';

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

const EVENT_COLUMNS = `
  id, code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
`;

export class SqliteEventRepository implements EventRepository {
  constructor(private readonly db: SqliteDatabase) {}

  create(input: CreateEventInput): Event {
    try {
      this.db
        .prepare(
          `INSERT INTO events (
            id, code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.id,
          input.code,
          input.name,
          input.venue,
          input.category,
          input.dateTime,
          input.ticketPrice,
          input.seatsAvailable,
          input.createdAt,
          input.updatedAt
        );
    } catch (err: unknown) {
      if (isUniqueConstraintError(err)) {
        throw new ConflictError(`Event code "${input.code}" already exists`);
      }
      throw err;
    }

    return { ...input };
  }

  findById(id: string): Event | null {
    const row = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE id = ?`)
      .get(id) as EventRow | undefined;

    return row ? mapRowToEvent(row) : null;
  }

  findByCode(code: string): Event | null {
    const row = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE UPPER(code) = ?`)
      .get(code.trim().toUpperCase()) as EventRow | undefined;

    return row ? mapRowToEvent(row) : null;
  }

  findUpcoming(nowIso: string): Event[] {
    const rows = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events WHERE date_time > ? ORDER BY date_time ASC`)
      .all(nowIso) as EventRow[];

    return rows.map(mapRowToEvent);
  }

  search(filters: EventSearchFilters): Event[] {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.q) {
      const pattern = `%${filters.q.trim().toLowerCase()}%`;
      conditions.push(
        '(LOWER(name) LIKE ? OR LOWER(code) LIKE ? OR LOWER(venue) LIKE ? OR LOWER(category) LIKE ?)'
      );
      params.push(pattern, pattern, pattern, pattern);
    }
    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.trim().toLowerCase()}%`);
    }
    if (filters.code) {
      conditions.push('LOWER(code) LIKE ?');
      params.push(`%${filters.code.trim().toLowerCase()}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.trim().toLowerCase()}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.trim().toLowerCase());
    }
    if (filters.fromDate) {
      conditions.push('date_time >= ?');
      params.push(filters.fromDate);
    }
    if (filters.toDate) {
      conditions.push('date_time <= ?');
      params.push(filters.toDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT ${EVENT_COLUMNS} FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map(mapRowToEvent);
  }

  update(id: string, input: UpdateEventInput): Event | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const next: Event = {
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

    try {
      this.db
        .prepare(
          `UPDATE events
           SET code = ?, name = ?, venue = ?, category = ?, date_time = ?,
               ticket_price = ?, seats_available = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          next.code,
          next.name,
          next.venue,
          next.category,
          next.dateTime,
          next.ticketPrice,
          next.seatsAvailable,
          next.updatedAt,
          id
        );
    } catch (err: unknown) {
      if (isUniqueConstraintError(err)) {
        throw new ConflictError(`Event code "${next.code}" already exists`);
      }
      throw err;
    }

    return next;
  }

  adjustSeats(id: string, delta: number, updatedAt: string): Event | null {
    // Atomic conditional update prevents seats_available from ever dropping below zero
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ? AND seats_available + ? >= 0`
      )
      .run(delta, updatedAt, id, delta);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }
}

function mapRowToEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
