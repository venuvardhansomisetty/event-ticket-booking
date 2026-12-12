import fs from 'fs';
import os from 'os';
import path from 'path';
import { createDatabase } from '../../src/db/database';
import { ConflictError } from '../../src/errors/AppError';
import { SqliteBookingRepository } from '../../src/repositories/SqliteBookingRepository';
import { SqliteEventRepository } from '../../src/repositories/SqliteEventRepository';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository';
import { BookingService } from '../../src/services/BookingService';

describe('SqliteBookingRepository (real temporary SQLite file)', () => {
  let tempDir: string;
  let dbPath: string;
  let db: ReturnType<typeof createDatabase>;
  let userRepo: SqliteUserRepository;
  let eventRepo: SqliteEventRepository;
  let bookingRepo: SqliteBookingRepository;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-booking-repo-'));
    dbPath = path.join(tempDir, 'test.db');
    db = createDatabase(dbPath);
    userRepo = new SqliteUserRepository(db);
    eventRepo = new SqliteEventRepository(db);
    bookingRepo = new SqliteBookingRepository(db);

    userRepo.create({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: '$2a$10$hash',
      role: 'user',
      createdAt: '2026-12-13T00:00:00.000Z',
    });

    eventRepo.create({
      id: 'evt-1',
      code: 'ROCK-1',
      name: 'Rock Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: '2027-01-15T19:00:00.000Z',
      ticketPrice: 50,
      seatsAvailable: 10,
      createdAt: '2026-12-13T00:00:00.000Z',
      updatedAt: '2026-12-13T00:00:00.000Z',
    });
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates bookings, joins event metadata in findByUserId, and updates status', () => {
    const created = bookingRepo.create({
      id: 'bk-1',
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 100,
      bookedAt: '2026-12-13T10:00:00.000Z',
      status: 'confirmed',
    });

    expect(bookingRepo.findById('bk-1')).toEqual(created);

    const mine = bookingRepo.findByUserId('user-1');
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({
      id: 'bk-1',
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
      eventCode: 'ROCK-1',
      eventName: 'Rock Show',
      venue: 'Arena',
      category: 'concert',
      eventDateTime: '2027-01-15T19:00:00.000Z',
    });

    const cancelled = bookingRepo.updateStatus('bk-1', 'cancelled');
    expect(cancelled?.status).toBe('cancelled');
  });

  it('rolls back seat changes if an error occurs inside runInTransaction', () => {
    expect(() =>
      bookingRepo.runInTransaction(() => {
        eventRepo.adjustSeats('evt-1', -4, '2026-12-13T11:00:00.000Z');
        throw new Error('Simulated failure after seat deduction');
      })
    ).toThrow('Simulated failure after seat deduction');

    expect(eventRepo.findById('evt-1')?.seatsAvailable).toBe(10);
  });

  it('prevents two users from booking the last seat via separate connections', () => {
    // Reduce seats to 1
    eventRepo.adjustSeats('evt-1', -9, '2026-12-13T11:00:00.000Z');
    userRepo.create({
      id: 'user-2',
      name: 'Bob',
      email: 'bob@example.com',
      passwordHash: '$2a$10$hash2',
      role: 'user',
      createdAt: '2026-12-13T00:00:00.000Z',
    });

    const db2 = createDatabase(dbPath);
    try {
      const service1 = new BookingService(bookingRepo, eventRepo);
      const service2 = new BookingService(
        new SqliteBookingRepository(db2),
        new SqliteEventRepository(db2)
      );

      const first = service1.bookTickets('user-1', 'evt-1', 1);
      expect(first.status).toBe('confirmed');

      expect(() => service2.bookTickets('user-2', 'evt-1', 1)).toThrow(ConflictError);
      expect(eventRepo.findById('evt-1')?.seatsAvailable).toBe(0);
    } finally {
      db2.close();
    }
  });
});
