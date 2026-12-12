import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User, UserRole } from '../domain/types';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { UserRepository } from '../repositories/UserRepository';
import { TokenService } from './TokenService';

const BCRYPT_SALT_ROUNDS = 10;
// Same message for both unknown email and wrong password so attackers cannot enumerate accounts
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly tokenService: TokenService
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const existing = this.userRepository.findByEmail(email);

    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    const user = this.userRepository.create({
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email,
      passwordHash,
      // Public signup must never allow choosing 'admin'
      role: 'user',
      createdAt: new Date().toISOString(),
    });

    return this.buildAuthResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const user = this.userRepository.findByEmail(email);

    if (!user) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    return this.buildAuthResult(user);
  }

  private buildAuthResult(user: User): AuthResult {
    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: toPublicUser(user),
    };
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}
