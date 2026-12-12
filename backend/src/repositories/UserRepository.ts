import { User, UserRole } from '../domain/types';

export interface CreateUserInput {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

/**
 * Persistence contract for users.
 * Services depend on this interface instead of SQLite directly (Dependency Inversion).
 */
export interface UserRepository {
  findByEmail(email: string): User | null;
  findById(id: string): User | null;
  create(input: CreateUserInput): User;
}
