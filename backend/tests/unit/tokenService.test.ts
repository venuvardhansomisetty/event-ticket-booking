import { UnauthorizedError } from '../../src/errors/AppError';
import { TokenService } from '../../src/services/TokenService';

describe('TokenService', () => {
  const secret = 'test-jwt-secret-at-least-32-characters-long';

  it('signs a payload and verifies it back to the same user claims', () => {
    const tokenService = new TokenService(secret, '1h');
    const token = tokenService.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'user',
    });

    expect(typeof token).toBe('string');

    const payload = tokenService.verify(token);
    expect(payload).toEqual({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'user',
    });
  });

  it('throws UnauthorizedError for a tampered or malformed token', () => {
    const tokenService = new TokenService(secret, '1h');

    expect(() => tokenService.verify('not.a.valid.jwt')).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError when verified with a different secret', () => {
    const issuer = new TokenService(secret, '1h');
    const verifier = new TokenService('different-secret-key-for-verification', '1h');

    const token = issuer.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'admin',
    });

    expect(() => verifier.verify(token)).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError for an expired token', () => {
    const tokenService = new TokenService(secret, '-1s');
    const token = tokenService.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'user',
    });

    expect(() => tokenService.verify(token)).toThrow(UnauthorizedError);
  });
});
