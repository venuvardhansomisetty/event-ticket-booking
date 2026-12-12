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
