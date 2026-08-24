/**
 * Unit tests for the reusable validation middleware.
 * The chains are executed manually against a fake request,
 * then we check what validate() does with the result.
 */
const { body } = require('express-validator');
const validate = require('../src/middleware/validate');

// helper: run a chain of rules against req, then call the middleware
function run(chain, req) {
  return Promise.all(chain.map((rule) => rule.run(req)));
}

function fakeRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('validate middleware', () => {
  test('calls next() when there are no validation errors', async () => {
    const chain = [body('email').isEmail(), body('password').isLength({ min: 6 })];
    const req = { body: { email: 'test@example.com', password: 'longenough' } };
    await run(chain, req);

    const next = jest.fn();
    validate(req, fakeRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  test('returns 422 with field-specific errors when validation fails', async () => {
    const chain = [body('email').isEmail(), body('password').isLength({ min: 6 })];
    const req = { body: { email: 'not-an-email', password: 'abc' } };
    await run(chain, req);

    const res = fakeRes();
    const next = jest.fn();
    validate(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
        expect.objectContaining({ field: 'password' }),
      ])
    );
  });

  test('reports missing required fields', async () => {
    const chain = [body('name').notEmpty().withMessage('Name is required')];
    const req = { body: {} };
    await run(chain, req);

    const res = fakeRes();
    validate(req, res, jest.fn());

    expect(res.statusCode).toBe(422);
    expect(res.body.errors[0]).toEqual({ field: 'name', message: 'Name is required' });
  });
});
