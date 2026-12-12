import fs from 'fs';
import os from 'os';
import path from 'path';
import { createDatabase } from '../../src/db/database';
import { ConflictError } from '../../src/errors/AppError';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository';

describe('SqliteUserRepository (real temporary SQLite file)', () => {
  let tempDir: string;
  let dbPath: string;
  let db: ReturnType<typeof createDatabase>;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-user-repo-'));
    dbPath = path.join(tempDir, 'nested', 'test.db');
    db = createDatabase(dbPath);
  });

  afterEach(() => {
    // Close SQLite before deleting the file (Windows locks open database files)
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates the SQLite database file on disk and persists/fetches users', () => {
    expect(fs.existsSync(dbPath)).toBe(true);

    const repo = new SqliteUserRepository(db);
    const created = repo.create({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: '$2a$10$hashed',
      role: 'user',
      createdAt: '2026-12-13T00:00:00.000Z',
    });

    expect(created).toEqual({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: '$2a$10$hashed',
      role: 'user',
      createdAt: '2026-12-13T00:00:00.000Z',
    });

    expect(repo.findByEmail('alice@example.com')).toEqual(created);
    expect(repo.findById('user-1')).toEqual(created);
    expect(repo.findByEmail('missing@example.com')).toBeNull();
    expect(repo.findById('missing-id')).toBeNull();
  });

  it('throws ConflictError if a duplicate email is inserted directly', () => {
    const repo = new SqliteUserRepository(db);
    repo.create({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: '$2a$10$hashed',
      role: 'user',
      createdAt: '2026-12-13T00:00:00.000Z',
    });

    expect(() =>
      repo.create({
        id: 'user-2',
        name: 'Alice 2',
        email: 'alice@example.com',
        passwordHash: '$2a$10$hashed2',
        role: 'user',
        createdAt: '2026-12-13T00:00:01.000Z',
      })
    ).toThrow(ConflictError);
  });
});
