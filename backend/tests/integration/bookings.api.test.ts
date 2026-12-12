import fs from 'fs';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { buildApp } from '../../src/app';
import { SqliteUserRepository } from '../../src/repositories/SqliteUserRepository';

describe('Bookings API integration (real SQLite file)', () => {
  const jwtSecret = 'bookings-integration-secret-32-chars-min';
  let tempDir: string;
  let app: ReturnType<typeof buildApp>['app'];
  let closeDb: () => void;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let eventId: string;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etb-bookings-api-'));
    const built = buildApp({
      dbPath: path.join(tempDir, 'test.db'),
      jwtSecret,
      jwtExpiresIn: '1h',
      corsOrigin: 'http://localhost:5173',
    });
    app = built.app;
    closeDb = () => built.db.close();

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

    const aliceRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    aliceToken = aliceRes.body.token;

    const bobRes = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    bobToken = bobRes.body.token;

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'SHOW-2027',
        name: 'Evening Theatre',
        venue: 'Grand Stage',
        category: 'theatre',
        dateTime: '2027-07-10T19:30:00.000Z',
        ticketPrice: 25,
        seatsAvailable: 5,
      });
    eventId = eventRes.body.id;
  });

  afterEach(() => {
    closeDb();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('requires authentication on booking and add-seats endpoints', async () => {
    expect((await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 })).status).toBe(401);
    expect((await request(app).post(`/api/events/${eventId}/add-seats`).send({ seats: 10 })).status).toBe(401);
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    expect((await request(app).post('/api/bookings/some-id/cancel')).status).toBe(401);
  });

  it('books tickets, calculates totalPrice, reduces seats, and lists user bookings', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body).toMatchObject({
      eventId,
      tickets: 2,
      totalPrice: 50,
      status: 'confirmed',
    });

    const eventAfter = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(eventAfter.body.seatsAvailable).toBe(3);

    const aliceBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceBookings.status).toBe(200);
    expect(aliceBookings.body).toHaveLength(1);
    expect(aliceBookings.body[0].eventCode).toBe('SHOW-2027');

    const bobBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobBookings.body).toEqual([]);
  });

  it('rejects invalid ticket counts, overbooking, and past events without changing seats', async () => {
    const invalidRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 0 });
    expect(invalidRes.status).toBe(400);

    const overbookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 6 });
    expect(overbookRes.status).toBe(409);

    const eventAfter = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(eventAfter.body.seatsAvailable).toBe(5);

    const pastEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'OLD-2020',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: '2020-02-01T18:00:00.000Z',
        ticketPrice: 15,
        seatsAvailable: 10,
      });

    const pastBookRes = await request(app)
      .post(`/api/events/${pastEvent.body.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    expect(pastBookRes.status).toBe(409);
  });

  it('prevents two concurrent users from booking the last seat', async () => {
    const singleSeatEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'LAST-1',
        name: 'Last Seat Show',
        venue: 'Tiny Club',
        category: 'concert',
        dateTime: '2027-08-01T20:00:00.000Z',
        ticketPrice: 40,
        seatsAvailable: 1,
      });

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/events/${singleSeatEvent.body.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${singleSeatEvent.body.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const eventAfter = await request(app)
      .get(`/api/events/${singleSeatEvent.body.id}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(eventAfter.body.seatsAvailable).toBe(0);
  });

  it('allows only admins to add seats to an event', async () => {
    const userAddRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ seats: 20 });
    expect(userAddRes.status).toBe(403);

    const adminAddRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 20 });
    expect(adminAddRes.status).toBe(200);
    expect(adminAddRes.body.seatsAvailable).toBe(25);
  });

  it('cancels own booking, restores seats, forbids other users, and rejects double cancel', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.id;

    const bobCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobCancel.status).toBe(403);

    const aliceCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceCancel.status).toBe(200);
    expect(aliceCancel.body.status).toBe('cancelled');

    const eventAfter = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(eventAfter.body.seatsAvailable).toBe(5);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(secondCancel.status).toBe(409);
  });
});
