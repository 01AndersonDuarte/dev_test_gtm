import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';

import { AppModule } from '../../src/app.module.js';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

const user = {
  name: 'Example User',
  cpf: '12345678901',
  email: 'user@example.com',
  password: 'StrongP@ssw0rd!',
};

describe('reference authentication HTTP and persistence', () => {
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
    await prisma.wallet.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a user and a zero-balance wallet, handles duplicates and signs in', async () => {
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send(user)
      .expect(200);
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send(user)
      .expect(200);
    const accounts = await prisma.user.findMany({ include: { wallets: true } });

    expect(accounts).toHaveLength(1);
    expect(accounts[0].wallets?.balance).toBe(0);
    expect(accounts[0].password).not.toBe(user.password);
    expect(await bcrypt.compare(user.password, accounts[0].password)).toBe(
      true,
    );

    const login = await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: user.email, password: user.password })
      .expect(200);
    expect(app.get(AuthService).checkToken(login.body.accessToken).sub).toBe(
      accounts[0].id,
    );
  });

  it('rejects invalid signup data and incorrect credentials', async () => {
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({ ...user, cpf: '123', password: 'short' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: user.email, password: user.password })
      .expect(401);
  });
});
