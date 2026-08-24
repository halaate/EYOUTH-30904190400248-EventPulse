/**
 * Integration tests: event CRUD, admin protection, validation.
 */
const request = require('supertest');
const app = require('../src/app');
const {
  connectTestDB,
  clearDB,
  closeDB,
  createAttendee,
  createAdmin,
  createCategory,
  createEvent,
} = require('./helpers');

beforeAll(connectTestDB);
afterEach(clearDB);
afterAll(closeDB);

function validEventBody(categoryId) {
  return {
    title: 'Integration Event',
    description: 'Created by an integration test',
    category: categoryId,
    date: '2026-12-01T18:00:00.000Z',
    city: 'Cairo',
    venue: 'Test Venue',
    capacity: 50,
  };
}

describe('POST /api/events', () => {
  test('admin can create an event; organizer is set automatically', async () => {
    const admin = await createAdmin();
    const category = await createCategory();

    const res = await request(app)
      .post('/api/events')
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(admin)}` })
      .send(validEventBody(category._id));

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Integration Event');
    expect(String(res.body.data.organizer)).toBe(String(admin._id));
    expect(res.body.data.category.name).toMatch(/TestCategory/); // populated
  });

  test('attendees are not allowed to create events (403)', async () => {
    const attendee = await createAttendee();
    const category = await createCategory();

    const res = await request(app)
      .post('/api/events')
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(attendee)}` })
      .send(validEventBody(category._id));

    expect(res.status).toBe(403);
  });

  test('invalid input returns 422 with field errors', async () => {
    const admin = await createAdmin();

    const res = await request(app)
      .post('/api/events')
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(admin)}` })
      .send({
        title: '',
        description: 'desc',
        category: 'not-a-mongo-id',
        date: 'tomorrow',
        city: 'Cairo',
        venue: 'Venue',
        capacity: -5,
      });

    expect(res.status).toBe(422);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['title', 'category', 'date', 'capacity']));
  });
});

describe('GET /api/events', () => {
  test('publicly lists events with pagination metadata and populated refs', async () => {
    await createEvent();
    await createEvent();

    const res = await request(app).get('/api/events?limit=1&page=1');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('total', 2);
    expect(res.body).toHaveProperty('page', 1);
    expect(res.body).toHaveProperty('limit', 1);
    expect(res.body).toHaveProperty('totalPages', 2);
    expect(typeof res.body.data[0].category).toBe('object');
    expect(typeof res.body.data[0].organizer).toBe('object');
  });

  test('returns 404 for an unknown but valid event id', async () => {
    const res = await request(app).get('/api/events/5f0f1b3b0000000000000000');
    expect(res.status).toBe(404);
  });

  test('returns 400 for a malformed event id (CastError handling)', async () => {
    const res = await request(app).get('/api/events/not-a-valid-id');
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/events/:id', () => {
  test('admin updates only the provided fields', async () => {
    const admin = await createAdmin();
    const event = await createEvent();

    const res = await request(app)
      .patch(`/api/events/${event._id}`)
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(admin)}` })
      .send({ city: 'Alexandria' });

    expect(res.status).toBe(200);
    expect(res.body.data.city).toBe('Alexandria');
    expect(res.body.data.title).toBe(event.title); // untouched
  });

  test('invalid values in body are rejected with 422', async () => {
    const admin = await createAdmin();
    const event = await createEvent();

    const res = await request(app)
      .patch(`/api/events/${event._id}`)
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(admin)}` })
      .send({ capacity: 0 });

    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('capacity');
  });

  test('malformed :id is rejected with 422 before hitting the database', async () => {
    const admin = await createAdmin();

    const res = await request(app)
      .patch('/api/events/bad-id')
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(admin)}` })
      .send({ city: 'Cairo' });

    expect(res.status).toBe(422);
  });

  test('attendee cannot update events (403)', async () => {
    const attendee = await createAttendee();
    const event = await createEvent();

    const res = await request(app)
      .patch(`/api/events/${event._id}`)
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(attendee)}` })
      .send({ city: 'X' });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  test('admin deletes an event and it disappears from the list', async () => {
    const admin = await createAdmin();
    const event = await createEvent();

    const del = await request(app)
      .delete(`/api/events/${event._id}`)
      .set({ Authorization: `Bearer ${require('../src/utils/generateToken')(admin)}` });
    expect(del.status).toBe(200);

    const get = await request(app).get(`/api/events/${event._id}`);
    expect(get.status).toBe(404);
  });
});
