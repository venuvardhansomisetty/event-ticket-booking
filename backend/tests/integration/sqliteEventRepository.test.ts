import fs from 'fs';
import os from 'os';
import path from 'path';
import { createDatabase } from '../../src/db/database';
import { ConflictError } from '../../src/errors/AppError';
import { SqliteEventRepository } from '../../src/repositories/SqliteEventRepository';

describe('SqliteEventRepository (real temporary SQLite file)', () => {
  let tempDir: string;
  let db: ReturnType<typeof createDatabase>;
  let repo: SqliteEventRepository;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-event-repo-'));
    db = createDatabase(path.join(tempDir, 'test.db'));
    repo = new SqliteEventRepository(db);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates, retrieves by id/code, updates, and deletes events', () => {
    const created = repo.create({
      id: 'evt-1',
      code: 'TECH-2026',
      name: 'TS Summit',
      venue: 'Main Hall',
      category: 'conference',
      dateTime: '2026-12-20T10:00:00.000Z',
      ticketPrice: 75,
      seatsAvailable: 100,
      createdAt: '2026-12-13T00:00:00.000Z',
      updatedAt: '2026-12-13T00:00:00.000Z',
    });

    expect(repo.findById('evt-1')).toEqual(created);
    expect(repo.findByCode('tech-2026')).toEqual(created);

    const updated = repo.update('evt-1', {
      name: 'TypeScript Summit',
      seatsAvailable: 80,
      updatedAt: '2026-12-13T01:00:00.000Z',
    });
    expect(updated?.name).toBe('TypeScript Summit');
    expect(updated?.seatsAvailable).toBe(80);

    expect(repo.delete('evt-1')).toBe(true);
    expect(repo.delete('evt-1')).toBe(false);
    expect(repo.findById('evt-1')).toBeNull();
  });

  it('throws ConflictError on duplicate event code', () => {
    repo.create({
      id: 'evt-1',
      code: 'TECH-2026',
      name: 'TS Summit',
      venue: 'Main Hall',
      category: 'conference',
      dateTime: '2026-12-20T10:00:00.000Z',
      ticketPrice: 75,
      seatsAvailable: 100,
      createdAt: '2026-12-13T00:00:00.000Z',
      updatedAt: '2026-12-13T00:00:00.000Z',
    });

    expect(() =>
      repo.create({
        id: 'evt-2',
        code: 'TECH-2026',
        name: 'Duplicate',
        venue: 'Hall B',
        category: 'conference',
        dateTime: '2026-12-21T10:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 50,
        createdAt: '2026-12-13T00:00:00.000Z',
        updatedAt: '2026-12-13T00:00:00.000Z',
      })
    ).toThrow(ConflictError);
  });

  it('lists upcoming events chronologically and supports multi-criteria search', () => {
    repo.create({
      id: 'evt-past',
      code: 'PAST-1',
      name: 'Old Show',
      venue: 'Club A',
      category: 'concert',
      dateTime: '2026-12-10T10:00:00.000Z',
      ticketPrice: 20,
      seatsAvailable: 10,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    repo.create({
      id: 'evt-jazz',
      code: 'JAZZ-1',
      name: 'Midnight Jazz',
      venue: 'Blue Hall',
      category: 'concert',
      dateTime: '2026-12-22T20:00:00.000Z',
      ticketPrice: 40,
      seatsAvailable: 60,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    repo.create({
      id: 'evt-conf',
      code: 'CONF-1',
      name: 'Craft Conf',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: '2026-12-18T09:00:00.000Z',
      ticketPrice: 120,
      seatsAvailable: 200,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    const upcoming = repo.findUpcoming('2026-12-13T00:00:00.000Z');
    expect(upcoming.map((e) => e.code)).toEqual(['CONF-1', 'JAZZ-1']);

    expect(repo.search({ name: 'jazz' }).map((e) => e.code)).toEqual(['JAZZ-1']);
    expect(repo.search({ venue: 'convention' }).map((e) => e.code)).toEqual(['CONF-1']);
    expect(repo.search({ category: 'CONCERT' }).map((e) => e.code)).toEqual([
      'PAST-1',
      'JAZZ-1',
    ]);
    expect(
      repo
        .search({
          fromDate: '2026-12-17T00:00:00.000Z',
          toDate: '2026-12-25T00:00:00.000Z',
          minPrice: 30,
          maxPrice: 50,
        })
        .map((e) => e.code)
    ).toEqual(['JAZZ-1']);
  });
});
