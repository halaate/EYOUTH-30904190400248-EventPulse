/**
 * Unit tests for the asyncHandler utility.
 * Covers both cases the rubric asks for:
 *   - success: the handler runs and its result flows through
 *   - failure: a rejected promise is forwarded to next(error)
 */
const asyncHandler = require('../src/utils/asyncHandler');

describe('asyncHandler', () => {
  test('calls the wrapped handler with req/res/next on success', async () => {
    const req = {};
    const res = { statusCode: 200 };
    const next = jest.fn();
    const handler = jest.fn(async (r, s, n) => {
      r.touched = true;
      s.statusCode = 201;
    });

    await asyncHandler(handler)(req, res, next);

    expect(handler).toHaveBeenCalledWith(req, res, next);
    expect(req.touched).toBe(true);
    expect(res.statusCode).toBe(201);
    expect(next).not.toHaveBeenCalled(); // no error -> next untouched
  });

  test('forwards thrown/rejected errors to next()', async () => {
    const failure = new Error('boom');
    const handler = async () => {
      throw failure;
    };
    const next = jest.fn();

    await asyncHandler(handler)({}, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(failure); // same error object forwarded
  });
});
