import dotenv from 'dotenv';
import { SignOptions } from 'jsonwebtoken';

dotenv.config();

export interface AppConfig {
  port: number;
  nodeEnv: string;
  dbPath: string;
  jwtSecret: string;
  jwtExpiresIn: SignOptions['expiresIn'];
  corsOrigin: string;
}

export interface SeedConfig {
  dbPath: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

/**
 * The only module allowed to read process.env directly.
 * Centralizing config makes missing variables fail fast at startup.
 */
export function loadConfig(): AppConfig {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.trim().length === 0) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  const parsedPort = Number(process.env.PORT ?? 3001);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3001;

  return {
    port,
    nodeEnv: process.env.NODE_ENV ?? 'development',
    dbPath: process.env.DB_PATH ?? './data/tickets.db',
    jwtSecret,
    jwtExpiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'],
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}

export function loadSeedConfig(): SeedConfig {
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@eventbook.local';
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.trim().length < 6) {
    throw new Error(
      'ADMIN_PASSWORD environment variable (min 6 chars) is required to seed admin'
    );
  }

  return {
    dbPath: process.env.DB_PATH ?? './data/tickets.db',
    adminName: process.env.ADMIN_NAME ?? 'Site Admin',
    adminEmail,
    adminPassword,
  };
}
