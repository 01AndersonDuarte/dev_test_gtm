import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

describe('authentication persistence and HTTP', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    process.env.JWT_SECRET = 'integration-test-secret';
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    await prisma.user.deleteMany();
  });
  afterAll(async () => {
    await app.close();
  });
  it('creates only one account for concurrent equivalent emails, stores a hash and authenticates', async () => {
    const [first, second] = await Promise.all([
      request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: ' User@Example.com ', password: 'password123' }),
      request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'user@example.com', password: 'password123' }),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const users = await prisma.user.findMany();
    expect(users).toHaveLength(1);
    expect(users[0].email).toBe('user@example.com');
    expect(users[0].passwordHash).not.toBe('password123');
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: ' USER@example.com ', password: 'password123' })
      .expect(200);
    expect(login.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 3600 });
    const payload = await app
      .get(JwtService)
      .verifyAsync(login.body.accessToken);
    expect(payload.sub).toBe(users[0].id);
    expect(payload.exp - payload.iat).toBe(3600);
  });
  it('rejects invalid input, unknown fields and wrong credentials', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'bad', password: 'short' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'a@example.com', password: 'password123', extra: true })
      .expect(400);
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'a@example.com', password: 'password123' })
      .expect(401);
  });
});
