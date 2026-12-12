import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError';
import { authenticate, requireAdmin } from '../../src/middleware/auth';
import { TokenService } from '../../src/services/TokenService';

describe('auth middleware', () => {
  const tokenService = new TokenService('middleware-test-secret-32-chars-min', '1h');

  function mockRes(): Response {
    return {} as Response;
  }

  describe('authenticate', () => {
    it('passes UnauthorizedError to next() when Authorization header is missing', () => {
      const req = { headers: {} } as Request;
      const next = jest.fn() as jest.MockedFunction<NextFunction>;

      authenticate(tokenService)(req, mockRes(), next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    });

    it('passes UnauthorizedError to next() when header is not a Bearer token', () => {
      const req = { headers: { authorization: 'Basic abc123' } } as Request;
      const next = jest.fn() as jest.MockedFunction<NextFunction>;

      authenticate(tokenService)(req, mockRes(), next);

      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    });

    it('attaches req.user and calls next() with no arguments for a valid Bearer token', () => {
      const token = tokenService.sign({
        userId: 'user-1',
        email: 'alice@example.com',
        role: 'user',
      });
      const req = { headers: { authorization: `Bearer ${token}` } } as Request;
      const next = jest.fn() as jest.MockedFunction<NextFunction>;

      authenticate(tokenService)(req, mockRes(), next);

      expect(req.user).toEqual({
        userId: 'user-1',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('requireAdmin', () => {
    it('passes UnauthorizedError when req.user is missing', () => {
      const req = {} as Request;
      const next = jest.fn() as jest.MockedFunction<NextFunction>;

      requireAdmin(req, mockRes(), next);

      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    });

    it('passes ForbiddenError when user role is not admin', () => {
      const req = {
        user: { userId: 'user-1', email: 'alice@example.com', role: 'user' },
      } as Request;
      const next = jest.fn() as jest.MockedFunction<NextFunction>;

      requireAdmin(req, mockRes(), next);

      expect(next.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
    });

    it('calls next() with no arguments when user role is admin', () => {
      const req = {
        user: { userId: 'admin-1', email: 'admin@example.com', role: 'admin' },
      } as Request;
      const next = jest.fn() as jest.MockedFunction<NextFunction>;

      requireAdmin(req, mockRes(), next);

      expect(next).toHaveBeenCalledWith();
    });
  });
});
