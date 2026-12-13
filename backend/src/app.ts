import cors from 'cors';
import express, { Express } from 'express';
import { SignOptions } from 'jsonwebtoken';
import { AuthController } from './controllers/AuthController';
import { BookingController } from './controllers/BookingController';
import { EventController } from './controllers/EventController';
import { createDatabase, SqliteDatabase } from './db/database';
import { authenticate } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { SqliteBookingRepository } from './repositories/SqliteBookingRepository';
import { SqliteEventRepository } from './repositories/SqliteEventRepository';
import { SqliteUserRepository } from './repositories/SqliteUserRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { createBookingRoutes } from './routes/bookingRoutes';
import { createEventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/AuthService';
import { BookingService } from './services/BookingService';
import { EventService } from './services/EventService';
import { TokenService } from './services/TokenService';

export interface BuildAppOptions {
  dbPath: string;
  jwtSecret: string;
  jwtExpiresIn?: SignOptions['expiresIn'];
  corsOrigin?: string;
}

export interface BuiltApp {
  app: Express;
  db: SqliteDatabase;
}

/**
 * Composition root: wires the SQLite database, repositories, services,
 * controllers, routes, and error middleware into a testable Express app.
 */
export function buildApp(options: BuildAppOptions): BuiltApp {
  const db = createDatabase(options.dbPath);

  const userRepository = new SqliteUserRepository(db);
  const eventRepository = new SqliteEventRepository(db);
  const bookingRepository = new SqliteBookingRepository(db);

  const tokenService = new TokenService(options.jwtSecret, options.jwtExpiresIn ?? '1d');
  const authService = new AuthService(userRepository, tokenService);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);
  const requireAuth = authenticate(tokenService);

  const allowedOrigins = parseCorsOrigins(options.corsOrigin ?? 'http://localhost:5173');

  const app = express();
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    })
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use(
    '/api/events',
    createEventRoutes(eventController, bookingController, requireAuth)
  );
  app.use('/api/bookings', createBookingRoutes(bookingController, requireAuth));

  // Must come after all routes so unmatched paths become 404s and errors return JSON
  app.use(notFound);
  app.use(errorHandler);

  return { app, db };
}

function parseCorsOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}
