import fs from 'fs';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import { createDatabase } from '../../src/db/database';
import { seedDatabase } from '../../src/db/seedData';
import { SqliteEventRepository } from '../../src/repositories/SqliteEventRepository';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository';

describe('seedDatabase (idempotent)', () => {
  let tempDir: string;
  let db: ReturnType<typeof createDatabase>;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-seed-'));
    db = createDatabase(path.join(tempDir, 'seed.db'));
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates an admin user and upcoming sample events, and is safe to run twice', () => {
    const baseNow = new Date('2026-12-13T10:00:00.000Z');
    const first = seedDatabase(db, {
      adminName: 'Site Admin',
      adminEmail: 'admin@eventbook.local',
      adminPassword: 'AdminPassword123!',
      now: baseNow,
    });

    expect(first.adminCreated).toBe(true);
    expect(first.eventsCreated).toBe(5);

    const userRepo = new SqliteUserRepository(db);
    const admin = userRepo.findByEmail('admin@eventbook.local');
    expect(admin?.role).toBe('admin');
    expect(bcrypt.compareSync('AdminPassword123!', admin!.passwordHash)).toBe(true);

    const eventRepo = new SqliteEventRepository(db);
    const upcoming = eventRepo.findUpcoming(baseNow.toISOString());
    expect(upcoming).toHaveLength(5);

    // Running a second time must not duplicate records or throw errors
    const second = seedDatabase(db, {
      adminName: 'Site Admin',
      adminEmail: 'admin@eventbook.local',
      adminPassword: 'AdminPassword123!',
      now: baseNow,
    });

    expect(second).toEqual({ adminCreated: false, eventsCreated: 0 });
  });
});
