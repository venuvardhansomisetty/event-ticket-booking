import bcrypt from 'bcryptjs';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError';
import { AuthService } from '../../src/services/AuthService';
import { TokenService } from '../../src/services/TokenService';
import { FakeUserRepository } from '../helpers/FakeUserRepository';

describe('AuthService', () => {
  const secret = 'unit-test-secret-key-at-least-32-chars';

  function createSut() {
    const userRepo = new FakeUserRepository();
    const tokenService = new TokenService(secret, '1h');
    const authService = new AuthService(userRepo, tokenService);
    return { userRepo, tokenService, authService };
  }

  describe('register', () => {
    it('registers a user with a hashed password, role "user", and returns token without passwordHash', async () => {
      const { userRepo, tokenService, authService } = createSut();

      const result = await authService.register({
        name: '  Alice Johnson  ',
        email: '  Alice@Example.com ',
        password: 'StrongPassword123!',
      });

      expect(result.user.name).toBe('Alice Johnson');
      expect(result.user.email).toBe('alice@example.com');
      expect(result.user.role).toBe('user');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(tokenService.verify(result.token)).toEqual({
        userId: result.user.id,
        email: 'alice@example.com',
        role: 'user',
      });

      const stored = userRepo.findByEmail('alice@example.com');
      expect(stored).not.toBeNull();
      expect(stored!.passwordHash).not.toBe('StrongPassword123!');
      expect(await bcrypt.compare('StrongPassword123!', stored!.passwordHash)).toBe(true);
    });

    it('throws ConflictError when registering an email that already exists (case-insensitive)', async () => {
      const { authService } = createSut();

      await authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      await expect(
        authService.register({
          name: 'Alice Clone',
          email: 'ALICE@example.com',
          password: 'AnotherPassword123!',
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    it('logs in an existing user with valid password and omits passwordHash', async () => {
      const { authService, tokenService } = createSut();

      const registered = await authService.register({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'MySecretPassword1!',
      });

      const loggedIn = await authService.login({
        email: ' BOB@Example.com ',
        password: 'MySecretPassword1!',
      });

      expect(loggedIn.user.id).toBe(registered.user.id);
      expect(loggedIn.user.email).toBe('bob@example.com');
      expect(loggedIn.user).not.toHaveProperty('passwordHash');
      expect(tokenService.verify(loggedIn.token).userId).toBe(registered.user.id);
    });

    it('uses the exact same UnauthorizedError message for unknown email and wrong password', async () => {
      const { authService } = createSut();

      await authService.register({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'MySecretPassword1!',
      });

      let unknownEmailError: unknown;
      let wrongPasswordError: unknown;

      try {
        await authService.login({
          email: 'nobody@example.com',
          password: 'MySecretPassword1!',
        });
      } catch (err) {
        unknownEmailError = err;
      }

      try {
        await authService.login({
          email: 'bob@example.com',
          password: 'WrongPassword!',
        });
      } catch (err) {
        wrongPasswordError = err;
      }

      expect(unknownEmailError).toBeInstanceOf(UnauthorizedError);
      expect(wrongPasswordError).toBeInstanceOf(UnauthorizedError);
      expect((unknownEmailError as Error).message).toBe(
        (wrongPasswordError as Error).message
      );
    });
  });
});
