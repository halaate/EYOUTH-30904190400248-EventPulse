/**
 * Unit tests for the AppError utility.
 */
const AppError = require('../src/utils/AppError');

describe('AppError', () => {
  test('stores message and status code', () => {
    const err = new AppError('Event not found', 404);
    expect(err.message).toBe('Event not found');
    expect(err.statusCode).toBe(404);
  });

  test('exposes status and isOperational flags', () => {
    const err = new AppError('Event is full', 409);
    expect(err.status).toBe(409);
    expect(err.isOperational).toBe(true);
  });

  test('defaults to status code 400 when none is given', () => {
    const err = new AppError('Something was wrong');
    expect(err.statusCode).toBe(400);
  });

  test('is a real Error instance', () => {
    expect(new AppError('oops')).toBeInstanceOf(Error);
  });
});
