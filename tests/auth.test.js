/**
 * Integration tests: register, login and authentication behavior.
 */
const request = require('supertest');
const app = require('../src/app');
const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const { connectTestDB, clearDB, closeDB, authHeader } = require('./helpers');

beforeAll(connectTestDB);
afterEach(clearDB);
afterAll(closeDB);

describe('POST /api/auth/register', () => {
  test('creates an attendee account with a hashed password and a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'New Person', email: 'new@example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.data.role).toBe('attendee');
    expect(res.body.data.email).toBe('new@example.com');
    // the raw or hashed password must never be returned
    expect(res.body.data.password).toBeUndefined();

    const saved = await User.findOne({ email: 'new@example.com' }).select('+password');
    expect(saved.password).not.toBe('secret123'); // it was hashed
  });

  test('rejects duplicate emails with 409', async () => {
    await User.create({ name: 'First', email: 'dupe@example.com', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Second', email: 'dupe@example.com', password: 'secret123' });

    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  test('returns a token and user info for correct credentials', async () => {
    await User.create({ name: 'Login Test', email: 'login@example.com', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.data.email).toBe('login@example.com');

    // the token payload identifies the user and their role
    const payload = jwt.decode(res.body.token);
    expect(payload.id).toBe(String(res.body.data._id));
    expect(payload.role).toBe('attendee');
  });

  test('returns 401 for a wrong password', async () => {
    await User.create({ name: 'Login Test', email: 'wrong@example.com', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'incorrect' });

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  test('returns 401 when the email does not exist', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'whatever' });

    expect(res.status).toBe(401);
  });
});

describe('authentication middleware behavior', () => {
  test('protected route rejects requests without a token (401)', async () => {
    const res = await request(app).get('/api/registrations/my');
    expect(res.status).toBe(401);
  });

  test('protected route rejects malformed Authorization headers (401)', async () => {
    const res = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', 'Token abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('protected route rejects tampered tokens (401)', async () => {
    const res = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', 'Bearer not.a.real.jwt');
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid token/i);
  });

  test('protected route rejects expired tokens (401)', async () => {
    const user = await User.create({
      name: 'Old Token',
      email: 'expired@example.com',
      password: 'secret123',
    });
    const expired = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' } // already expired
    );

    const res = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });

  test('a valid token reaches the protected route (200)', async () => {
    const user = await User.create({
      name: 'Good Token',
      email: 'goodtoken@example.com',
      password: 'secret123',
    });

    const res = await request(app).get('/api/registrations/my').set(authHeader(user));
    expect(res.status).toBe(200);
  });
});
