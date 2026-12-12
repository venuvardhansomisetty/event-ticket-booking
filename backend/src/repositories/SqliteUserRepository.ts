import { SqliteDatabase } from '../db/database';
import { User, UserRole } from '../domain/types';
import { ConflictError } from '../errors/AppError';
import { CreateUserInput, UserRepository } from './UserRepository';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export class SqliteUserRepository implements UserRepository {
  constructor(private readonly db: SqliteDatabase) {}

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as UserRow | undefined;

    return row ? mapRowToUser(row) : null;
  }

  findById(id: string): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? mapRowToUser(row) : null;
  }

  create(input: CreateUserInput): User {
    try {
      this.db
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.id,
          input.name,
          input.email,
          input.passwordHash,
          input.role,
          input.createdAt
        );
    } catch (err: unknown) {
      if (isUniqueConstraintError(err)) {
        throw new ConflictError('An account with this email already exists');
      }
      throw err;
    }

    return { ...input };
  }
}

function mapRowToUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code: unknown }).code === 'string' &&
    (err as { code: string }).code.startsWith('SQLITE_CONSTRAINT')
  );
}
