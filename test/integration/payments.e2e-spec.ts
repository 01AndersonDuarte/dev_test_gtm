import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { StripePixClient } from '../../src/modules/payment-gateway/stripe/stripe-pix.client.js';
import { vi } from 'vitest';
import { PaymentRejectedError } from '../../src/modules/payment-gateway/contracts/payment-gateway.js';

describe('payments', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  const create = vi.fn();

  beforeAll(async () => {
    process.env.JWT_SECRET = 'integration-test-secret';
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StripePixClient)
      .useValue({ create })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({
        name: 'User',
        cpf: '12345678901',
        email: 'payments@example.com',
        password: 'StrongP@ssw0rd!',
      })
      .expect(200);
    const login = await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: 'payments@example.com', password: 'StrongP@ssw0rd!' })
      .expect(200);
    token = login.body.accessToken;
  });

  beforeEach(async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.movie.upsert({
      where: { id: '00000000-0000-4000-8000-000000000002' },
      create: {
        id: '00000000-0000-4000-8000-000000000002',
        title: 'Horizonte',
        priceCents: 1500,
      },
      update: { priceCents: 1500 },
    });
    create.mockReset().mockImplementation(async (id: string) => ({
      gatewayTradeNo: `pi_${id}`,
      pixCode: 'pix-test',
    }));
  });

  afterAll(async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  it('allows concurrent payments for the same digital movie and reuses a reference', async () => {
    const movieId = '00000000-0000-4000-8000-000000000002';
    const paymentId = randomUUID();
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({
        name: 'Second',
        cpf: '11223344556',
        email: 'second@example.com',
        password: 'StrongP@ssw0rd!',
      })
      .expect(200);
    const secondLogin = await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: 'second@example.com', password: 'StrongP@ssw0rd!' })
      .expect(200);
    const send = (id: string, accessToken = token) =>
      request(app.getHttpServer())
        .post('/payments')
        .auth(accessToken, { type: 'bearer' })
        .send({ paymentId: id, movieId });
    const [first, second] = await Promise.all([
      send(paymentId),
      send(randomUUID(), secondLogin.body.accessToken),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 201]);
    const winner = paymentId;
    const repeat = await send(winner);
    expect(repeat.status).toBe(200);
    expect(repeat.body.pixCode).toBe('pix-test');
    expect(create).toHaveBeenCalledTimes(2);
    expect(create).toHaveBeenCalledWith(winner, 1500);
    await request(app.getHttpServer())
      .get('/payments/' + winner)
      .auth(token, { type: 'bearer' })
      .expect(200);
  });

  it('keeps an uncertain payment pending and avoids another gateway call', async () => {
    create.mockRejectedValue(new Error('timeout'));
    const paymentId = randomUUID();
    const body = { paymentId, movieId: '00000000-0000-4000-8000-000000000002' };
    const first = await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(503);
    expect(first.body.paymentId).toBe(paymentId);
    const repeat = await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(200);
    expect(repeat.body.status).toBe('PENDING');
    expect(create).toHaveBeenCalledTimes(1);
  });
  it('releases a reservation after a definitive rejection', async () => {
    create.mockRejectedValueOnce(new PaymentRejectedError('invalid'));
    const movieId = '00000000-0000-4000-8000-000000000002';
    const paymentId = randomUUID();
    await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .send({ movieId, paymentId })
      .expect(502);
    expect(
      (await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } }))
        .status,
    ).toBe('FAILED');
    await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .send({ movieId, paymentId: randomUUID() })
      .expect(201);
  });

  it('rejects invalid requests and protects payments from other users', async () => {
    const movieId = '00000000-0000-4000-8000-000000000002';
    const paymentId = randomUUID();
    await request(app.getHttpServer())
      .post('/payments')
      .send({ movieId, paymentId })
      .expect(401);
    await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .send({ movieId, paymentId: 'invalid' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .send({ movieId, paymentId })
      .expect(201);
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({
        name: 'Other',
        cpf: '10987654321',
        email: 'other@example.com',
        password: 'StrongP@ssw0rd!',
      })
      .expect(200);
    const other = await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: 'other@example.com', password: 'StrongP@ssw0rd!' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/payments/' + paymentId)
      .auth(other.body.accessToken, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .post('/payments')
      .auth(other.body.accessToken, { type: 'bearer' })
      .send({ movieId, paymentId })
      .expect(409);
  });
  it('sends one charge for simultaneous repetitions of the same reference', async () => {
    const body = {
      movieId: '00000000-0000-4000-8000-000000000002',
      paymentId: randomUUID(),
    };
    const send = () =>
      request(app.getHttpServer())
        .post('/payments')
        .auth(token, { type: 'bearer' })
        .send(body);
    const responses = await Promise.all([send(), send()]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 201,
    ]);
    expect(create).toHaveBeenCalledTimes(1);
  });
});
