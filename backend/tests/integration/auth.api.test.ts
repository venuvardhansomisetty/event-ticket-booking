import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { buildApp } from '../../src/app';

describe('Auth API integration (real SQLite file)', () => {
  let tempDir: string;
  let closeDb: (() => void) | undefined;
  let app: ReturnType<typeof buildApp>['app'];

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-auth-api-'));
    const built = buildApp({
      dbPath: path.join(tempDir, 'test.db'),
      jwtSecret: 'integration-test-secret-32-characters',
      jwtExpiresIn: '1h',
      corsOrigin: 'http://localhost:5173',
    });
    app = built.app;
    closeDb = () => built.db.close();
  });

  afterEach(() => {
    closeDb?.();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('responds 200 on GET /health', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('registers a user, ignores any role field in payload, and omits passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('returns 409 when registering a duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  it('returns 400 on invalid registration payload', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('logs in a registered user and returns a token without passwordHash', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({
      name: 'Bob',
      email: 'bob@example.com',
      role: 'user',
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('returns 401 with the same message for unknown email and wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const unknownRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123!',
    });
    const wrongPassRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword!',
    });

    expect(unknownRes.status).toBe(401);
    expect(wrongPassRes.status).toBe(401);
    expect(unknownRes.body.error).toBe(wrongPassRes.body.error);
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-route');

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it('normalizes trailing slashes and supports comma-separated CORS_ORIGIN values', async () => {
    const corsBuilt = buildApp({
      dbPath: path.join(tempDir, 'cors-test.db'),
      jwtSecret: 'integration-test-secret-32-characters',
      corsOrigin: 'http://localhost:5173, https://frontend-mljl.vercel.app/',
    });

    try {
      const res = await request(corsBuilt.app)
        .options('/api/auth/register')
        .set('Origin', 'https://frontend-mljl.vercel.app')
        .set('Access-Control-Request-Method', 'POST');

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe(
        'https://frontend-mljl.vercel.app'
      );
    } finally {
      corsBuilt.db.close();
    }
  });
});
