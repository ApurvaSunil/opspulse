const request = require('supertest');
const User = require('../models/User');
const app = require('../app');

jest.mock('../models/User', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

describe('auth request validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('registration returns clear errors for missing name, email, and password', async () => {
    const response = await request(app).post('/api/auth/register').send({});

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        { field: 'name', message: 'Name is required' },
        { field: 'email', message: 'A valid email is required' },
        { field: 'password', message: 'Password is required' },
      ])
    );
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('registration rejects invalid emails and passwords shorter than six characters', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'not-an-email', password: '12345' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        { field: 'email', message: 'A valid email is required' },
        { field: 'password', message: 'Password must be at least 6 characters long' },
      ])
    );
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('login rejects missing or invalid credentials before controller work', async () => {
    const response = await request(app).post('/api/auth/login').send({});

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        { field: 'email', message: 'A valid email is required' },
        { field: 'password', message: 'Password is required' },
      ])
    );
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test.each(['/register', '/login'])(
    '%s does not expose internal errors in 500 responses',
    async (path) => {
      User.findOne.mockRejectedValueOnce(new Error('sensitive database detail'));
      const payload =
        path === '/register'
          ? { name: 'Test User', email: 'test@example.com', password: '123456' }
          : { email: 'test@example.com', password: '123456' };

      const response = await request(app).post(`/api/auth${path}`).send(payload);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message: 'Server error' });
      expect(response.text).not.toContain('sensitive database detail');
    }
  );
});
