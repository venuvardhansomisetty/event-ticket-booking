import { SqliteDatabase } from '../db/database';
import { Booking, BookingStatus, BookingWithEvent } from '../domain/types';
import { BookingRepository, CreateBookingInput } from './BookingRepository';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
}

export class SqliteBookingRepository implements BookingRepository {
  constructor(private readonly db: SqliteDatabase) {}

  runInTransaction<T>(fn: () => T): T {
    // `.immediate()` acquires a write lock right away so concurrent bookings serialize safely
    const tx = this.db.transaction(fn);
    return tx.immediate();
  }

  create(input: CreateBookingInput): Booking {
    this.db
      .prepare(
        `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.id,
        input.userId,
        input.eventId,
        input.tickets,
        input.totalPrice,
        input.bookedAt,
        input.status
      );

    return { ...input };
  }

  findById(id: string): Booking | null {
    const row = this.db
      .prepare(
        `SELECT id, user_id, event_id, tickets, total_price, booked_at, status
         FROM bookings WHERE id = ?`
      )
      .get(id) as BookingRow | undefined;

    return row ? mapRowToBooking(row) : null;
  }

  findByUserId(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.code AS event_code, e.name AS event_name, e.venue, e.category, e.date_time AS event_date_time
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map((row) => ({
      ...mapRowToBooking(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
    }));
  }

  updateStatus(id: string, status: BookingStatus): Booking | null {
    const result = this.db
      .prepare('UPDATE bookings SET status = ? WHERE id = ?')
      .run(status, id);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }
}

function mapRowToBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}
