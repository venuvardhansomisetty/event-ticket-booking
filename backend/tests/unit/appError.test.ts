import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/errors/AppError';

describe('AppError hierarchy', () => {
  it('sets statusCode, message, name, and isOperational on AppError', () => {
    const err = new AppError('Something went wrong', 500);

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
    expect(err.message).toBe('Something went wrong');
    expect(err.statusCode).toBe(500);
    expect(err.name).toBe('AppError');
    expect(err.isOperational).toBe(true);
  });

  it.each([
    { ErrorClass: ValidationError, expectedStatus: 400, expectedName: 'ValidationError' },
    { ErrorClass: UnauthorizedError, expectedStatus: 401, expectedName: 'UnauthorizedError' },
    { ErrorClass: ForbiddenError, expectedStatus: 403, expectedName: 'ForbiddenError' },
    { ErrorClass: NotFoundError, expectedStatus: 404, expectedName: 'NotFoundError' },
    { ErrorClass: ConflictError, expectedStatus: 409, expectedName: 'ConflictError' },
  ])(
    '$expectedName uses status code $expectedStatus and preserves custom message',
    ({ ErrorClass, expectedStatus, expectedName }) => {
      const err = new ErrorClass('Custom error message');

      expect(err).toBeInstanceOf(Error);
      expect(err).toBeInstanceOf(AppError);
      expect(err).toBeInstanceOf(ErrorClass);
      expect(err.statusCode).toBe(expectedStatus);
      expect(err.name).toBe(expectedName);
      expect(err.message).toBe('Custom error message');
      expect(err.isOperational).toBe(true);
    }
  );

  it('provides a clear default message when none is passed', () => {
    expect(new ValidationError().message).toBe('Validation failed');
    expect(new UnauthorizedError().message).toBe('Authentication required');
    expect(new ForbiddenError().message).toBe('Access denied');
    expect(new NotFoundError().message).toBe('Resource not found');
    expect(new ConflictError().message).toBe('Resource conflict');
  });
});
