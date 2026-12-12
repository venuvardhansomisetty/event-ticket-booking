import { User } from '../../src/domain/types';
import { CreateUserInput, UserRepository } from '../../src/repositories/UserRepository';

/**
 * In-memory fake repository used to unit-test AuthService fast without SQLite.
 */
export class FakeUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  findByEmail(email: string): User | null {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) {
        return { ...user };
      }
    }
    return null;
  }

  findById(id: string): User | null {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  create(input: CreateUserInput): User {
    const user: User = { ...input };
    this.users.set(user.id, user);
    return { ...user };
  }
}
