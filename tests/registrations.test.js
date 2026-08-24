/**
 * Integration tests: registrations, duplicates, capacity, ownership.
 * Includes a model-level test proving the unique compound index works.
 */
const request = require('supertest');
const app = require('../src/app');
const Registration = require('../src/models/Registration');
const {
  connectTestDB,
  clearDB,
  closeDB,
  createAttendee,
  createEvent,
  authHeader,
} = require('./helpers');

beforeAll(connectTestDB);
afterEach(clearDB);
afterAll(closeDB);

async function registerFor(event, user) {
  return request(app)
    .post('/api/registrations')
    .set(authHeader(user))
    .send({ eventId: String(event._id) });
}

describe('POST /api/registrations', () => {
  test('attendee can register for an event (201)', async () => {
    const user = await createAttendee();
    const event = await createEvent();

    const res = await registerFor(event, user);

    expect(res.status).toBe(201);
    expect(String(res.body.data.event)).toBe(String(event._id));
    expect(String(res.body.data.attendee)).toBe(String(user._id));
  });

  test('duplicate registration is rejected by the controller check (409)', async () => {
    const user = await createAttendee();
    const event = await createEvent();

    await registerFor(event, user);
    const res = await registerFor(event, user);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test('the unique compound index rejects duplicates at the database level', async () => {
    const user = await createAttendee();
    const event = await createEvent();

    await Registration.create({ event: event._id, attendee: user._id });
    // make sure the index exists before asserting the rejection
    await Registration.syncIndexes();

    await expect(
      Registration.create({ event: event._id, attendee: user._id })
    ).rejects.toMatchObject({ code: 11000 });
  });

  test('a full event rejects new registrations (409)', async () => {
    const first = await createAttendee('first@test.com');
    const second = await createAttendee('second@test.com');
    const event = await createEvent({ capacity: 1 });

    await registerFor(event, first); // fills the single seat
    const res = await registerFor(event, second);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/full/i);

    const count = await Registration.countDocuments({ event: event._id });
    expect(count).toBe(1); // capacity was never exceeded
  });

  test('invalid eventId fails validation with 422', async () => {
    const user = await createAttendee();

    const res = await request(app)
      .post('/api/registrations')
      .set(authHeader(user))
      .send({ eventId: 'garbage' });

    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('eventId');
  });

  test('nonexistent but valid eventId returns 404', async () => {
    const user = await createAttendee();

    const res = await request(app)
      .post('/api/registrations')
      .set(authHeader(user))
      .send({ eventId: '5f0f1b3b0000000000000000' });

    expect(res.status).toBe(404);
  });

  test('unauthenticated requests are rejected (401)', async () => {
    const res = await request(app).post('/api/registrations').send({});
    expect(res.status).toBe(401);
  });
});

describe('GET /api/registrations/my', () => {
  test('returns only the logged-in user registrations, populated', async () => {
    const mine = await createAttendee('mine@test.com');
    const other = await createAttendee('other@test.com');
    const eventA = await createEvent({ title: 'Event A' });
    const eventB = await createEvent({ title: 'Event B' });

    await registerFor(eventA, mine);
    await registerFor(eventB, mine);
    await registerFor(eventA, other); // belongs to someone else

    const res = await request(app).get('/api/registrations/my').set(authHeader(mine));

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2); // not 3 - other's registration is hidden
    expect(res.body.data.every((r) => typeof r.event === 'object')).toBe(true);
    expect(res.body.data.map((r) => r.event.title).sort()).toEqual(['Event A', 'Event B']);
  });

  test('returns an empty list for users with no registrations', async () => {
    const user = await createAttendee('empty@test.com');

    const res = await request(app).get('/api/registrations/my').set(authHeader(user));

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });
});

describe('DELETE /api/registrations/:id', () => {
  test('owner can cancel their own registration (200)', async () => {
    const user = await createAttendee();
    const event = await createEvent();

    const created = await registerFor(event, user);
    const id = created.body.data._id;

    const res = await request(app)
      .delete(`/api/registrations/${id}`)
      .set(authHeader(user));

    expect(res.status).toBe(200);
    expect(await Registration.findById(id)).toBeNull();
  });

  test('cancelling someone else registration is forbidden (403)', async () => {
    const owner = await createAttendee('owner@test.com');
    const attacker = await createAttendee('attacker@test.com');
    const event = await createEvent();

    const created = await registerFor(event, owner);
    const id = created.body.data._id;

    const res = await request(app)
      .delete(`/api/registrations/${id}`)
      .set(authHeader(attacker));

    expect(res.status).toBe(403);
    // the registration still exists
    expect(await Registration.findById(id)).not.toBeNull();
  });

  test('cancelling twice returns 404 the second time', async () => {
    const user = await createAttendee();
    const event = await createEvent();

    const created = await registerFor(event, user);
    const id = created.body.data._id;

    await request(app).delete(`/api/registrations/${id}`).set(authHeader(user));
    const second = await request(app)
      .delete(`/api/registrations/${id}`)
      .set(authHeader(user));

    expect(second.status).toBe(404);
  });

  test('freeing a seat allows someone else to register again', async () => {
    const first = await createAttendee('first2@test.com');
    const waiting = await createAttendee('waiting@test.com');
    const event = await createEvent({ capacity: 1 });

    const seat = await registerFor(event, first);
    expect((await registerFor(event, waiting)).status).toBe(409); // full

    await request(app)
      .delete(`/api/registrations/${seat.body.data._id}`)
      .set(authHeader(first));

    expect((await registerFor(event, waiting)).status).toBe(201); // seat freed
  });
});
