import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { UserRole } from '../domain/types';
import { UnauthorizedError } from '../errors/AppError';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Wraps JWT signing and verification so the rest of the app does not depend
 * on jsonwebtoken types or error shapes directly.
 */
export class TokenService {
  private readonly secret: string;
  private readonly expiresIn: SignOptions['expiresIn'];

  constructor(secret: string, expiresIn: SignOptions['expiresIn'] = '1d') {
    if (!secret || secret.trim().length === 0) {
      throw new Error('JWT secret must be configured');
    }
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  sign(payload: AuthTokenPayload): string {
    // Store userId in standard JWT `sub` (subject) claim along with email and role
    return jwt.sign(
      { email: payload.email, role: payload.role },
      this.secret,
      { subject: payload.userId, expiresIn: this.expiresIn }
    );
  }

  verify(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as JwtPayload | string;

      if (typeof decoded === 'string' || !decoded.sub) {
        throw new UnauthorizedError('Invalid or expired token');
      }

      const email = decoded.email;
      const role = decoded.role;

      if (typeof email !== 'string' || (role !== 'user' && role !== 'admin')) {
        throw new UnauthorizedError('Invalid or expired token');
      }

      return {
        userId: decoded.sub,
        email,
        role,
      };
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        throw err;
      }
      // Collapse all JWT errors (expired, malformed, wrong signature) into 401
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
