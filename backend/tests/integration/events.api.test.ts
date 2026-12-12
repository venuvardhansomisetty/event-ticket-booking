import fs from 'fs';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { buildApp } from '../../src/app';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository';

describe('Events API integration (real SQLite file)', () => {
  const jwtSecret = 'events-integration-secret-32-chars-min';
  let tempDir: string;
  let app: ReturnType<typeof buildApp>['app'];
  let closeDb: () => void;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-events-api-'));
    const built = buildApp({
      dbPath: path.join(tempDir, 'test.db'),
      jwtSecret,
      jwtExpiresIn: '1h',
      corsOrigin: 'http://localhost:5173',
    });
    app = built.app;
    closeDb = () => built.db.close();

    // Seed an admin directly in SQLite (admins can never register via public API)
    const userRepo = new SqliteUserRepository(built.db);
    userRepo.create({
      id: 'admin-1',
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: bcrypt.hashSync('AdminPass123!', 4),
      role: 'admin',
      createdAt: new Date().toISOString(),
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'AdminPass123!',
    });
    adminToken = adminLogin.body.token;

    const userRegister = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'UserPass123!',
    });
    userToken = userRegister.body.token;
  });

  afterEach(() => {
    closeDb();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const sampleEvent = {
    code: 'conf-2027',
    name: 'Craft Conference 2027',
    venue: 'Grand Hall',
    category: 'conference',
    dateTime: '2027-06-15T09:00:00.000Z',
    ticketPrice: 99,
    seatsAvailable: 150,
  };

  it('requires authentication on all event endpoints', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).get('/api/events/search')).status).toBe(401);
    expect((await request(app).post('/api/events').send(sampleEvent)).status).toBe(401);
  });

  it('forbids regular users from creating, updating, or deleting events (403)', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent);
    expect(createRes.status).toBe(403);

    const adminCreated = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);
    const eventId = adminCreated.body.id;

    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked Name' });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(deleteRes.status).toBe(403);
  });

  it('allows admin to create, update, and delete events and rejects duplicate codes', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    expect(createRes.status).toBe(201);
    expect(createRes.body.code).toBe('CONF-2027');
    const eventId = createRes.body.id;

    const duplicateRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);
    expect(duplicateRes.status).toBe(409);

    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Craft Conf Updated', ticketPrice: 110 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.name).toBe('Craft Conf Updated');
    expect(updateRes.body.ticketPrice).toBe(110);

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(afterDelete.status).toBe(404);
  });

  it('lists upcoming events and supports search filters before :id route', async () => {
    // Past event should not appear in GET /api/events
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'PAST-2020',
        name: 'Past Concert',
        venue: 'Old Theater',
        category: 'concert',
        dateTime: '2020-01-01T18:00:00.000Z',
        ticketPrice: 20,
        seatsAvailable: 10,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'JAZZ-2027',
        name: 'Summer Jazz',
        venue: 'River Park',
        category: 'concert',
        dateTime: '2027-05-01T19:00:00.000Z',
        ticketPrice: 40,
        seatsAvailable: 80,
      });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.map((e: { code: string }) => e.code)).toEqual([
      'JAZZ-2027',
      'CONF-2027',
    ]);

    const searchRes = await request(app)
      .get('/api/events/search')
      .query({ category: 'concert', minPrice: '30', maxPrice: '60', venue: 'river' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.map((e: { code: string }) => e.code)).toEqual(['JAZZ-2027']);
  });
});
