const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const prisma = require('../src/config/db');

let adminToken;
let userToken;
let postId;

beforeAll(async () => {
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin',
      password: await bcrypt.hash('admin123', 10),
      role: 'ADMIN',
    },
  });

  await prisma.user.create({
    data: {
      email: 'user@example.com',
      name: 'User',
      password: await bcrypt.hash('user123', 10),
      role: 'USER',
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Auth', () => {
  test('register new user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: `new${Date.now()}@example.com`,
      name: 'New User',
      password: 'password123',
    });
    expect(res.statusCode).toBe(201);
  });

  test('login admin', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'admin123',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    adminToken = res.body.accessToken;
  });

  test('login user', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'user123',
    });
    expect(res.statusCode).toBe(200);
    userToken = res.body.accessToken;
  });

  test('login wrong password -> 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'wrong',
    });
    expect(res.statusCode).toBe(401);
  });

  test('refresh token', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'user123',
    });
    const cookie = login.headers['set-cookie'];
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(res.statusCode).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  test('logout', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.statusCode).toBe(200);
  });
});

describe('RBAC', () => {
  test('protected route without token -> 401', async () => {
    const res = await request(app).get('/api/users');
    expect(res.statusCode).toBe(401);
  });

  test('USER cannot list all users -> 403', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${userToken}`);
    expect(res.statusCode).toBe(403);
  });

  test('ADMIN can list users -> 200', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
  });

  test('USER cannot change role -> 403', async () => {
    const res = await request(app)
      .patch('/api/users/1/role')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ role: 'ADMIN' });
    expect(res.statusCode).toBe(403);
  });
});

describe('Posts CRUD with JWT', () => {
  test('create post as USER', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Test Post', content: 'Content', published: true, tags: ['js'] });
    expect(res.statusCode).toBe(201);
    postId = res.body.id;
  });

  test('update own post', async () => {
    const res = await request(app)
      .patch(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Updated' });
    expect(res.statusCode).toBe(200);
  });

  test('delete own post', async () => {
    const res = await request(app)
      .delete(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.statusCode).toBe(204);
  });

  test('413 payload too large', async () => {
    const big = 'a'.repeat(2000);
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: big, content: big });
    expect(res.statusCode).toBe(413);
  });
});