import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { SqliteEventRepository } from '../repositories/SqliteEventRepository';
import { SqliteUserRepository } from '../repositories/SqliteUserRepository';
import { SqliteDatabase } from './database';

const SEED_SALT_ROUNDS = 10;

export interface SeedOptions {
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  now?: Date;
}

export interface SeedSummary {
  adminCreated: boolean;
  eventsCreated: number;
}

function futureIsoDate(base: Date, daysAhead: number, hourUtc: number): string {
  const date = new Date(base.getTime());
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates the admin account and starter upcoming events idempotently so
 * running the seed script more than once never creates duplicates or fails.
 */
export function seedDatabase(db: SqliteDatabase, options: SeedOptions): SeedSummary {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const userRepo = new SqliteUserRepository(db);
  const eventRepo = new SqliteEventRepository(db);

  const normalizedEmail = options.adminEmail.trim().toLowerCase();
  let adminCreated = false;

  if (!userRepo.findByEmail(normalizedEmail)) {
    userRepo.create({
      id: crypto.randomUUID(),
      name: options.adminName.trim(),
      email: normalizedEmail,
      passwordHash: bcrypt.hashSync(options.adminPassword, SEED_SALT_ROUNDS),
      role: 'admin',
      createdAt: nowIso,
    });
    adminCreated = true;
  }

  const sampleEvents = [
    {
      code: 'JAZZ-201',
      name: 'Autumn Courtyard Jazz',
      venue: 'Botanical Pavilion',
      category: 'concert',
      dateTime: futureIsoDate(now, 10, 19),
      ticketPrice: 499,
      seatsAvailable: 80,
    },
    {
      code: 'CRAFT-302',
      name: 'Clean Code & TDD Summit',
      venue: 'Foundry Auditorium',
      category: 'conference',
      dateTime: futureIsoDate(now, 18, 9),
      ticketPrice: 1499,
      seatsAvailable: 140,
    },
    {
      code: 'STAD-104',
      name: 'City Derby Finals',
      venue: 'Northside Stadium',
      category: 'sports',
      dateTime: futureIsoDate(now, 24, 16),
      ticketPrice: 799,
      seatsAvailable: 200,
    },
    {
      code: 'STAGE-09',
      name: 'The Glass Menagerie',
      venue: 'Royal Lyceum Theatre',
      category: 'theatre',
      dateTime: futureIsoDate(now, 31, 20),
      ticketPrice: 650,
      seatsAvailable: 65,
    },
    {
      code: 'FOLIO-12',
      name: 'Chamber Strings by Candlelight',
      venue: 'Old Library Hall',
      category: 'concert',
      dateTime: futureIsoDate(now, 40, 18),
      ticketPrice: 399,
      seatsAvailable: 12,
    },
  ];

  let eventsCreated = 0;
  for (const sample of sampleEvents) {
    if (!eventRepo.findByCode(sample.code)) {
      eventRepo.create({
        id: crypto.randomUUID(),
        ...sample,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      eventsCreated += 1;
    }
  }

  return { adminCreated, eventsCreated };
}
