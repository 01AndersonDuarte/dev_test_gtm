import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { vi } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { PaymentsRepository } from '../../src/modules/payments/payments.repository.js';
import { StripePixClient } from '../../src/modules/payments/stripe/stripe-pix.client.js';
import { PaymentRejectedError } from '../../src/modules/payments/payment-notification.js';

const movieId = '00000000-0000-4000-8000-000000000002';
describe('movie rentals', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let otherToken: string;
  const create = vi.fn();

  async function signUp(email: string, cpf: string) {
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({ name: 'User', cpf, email, password: 'StrongP@ssw0rd!' })
      .expect(200);
    const login = await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email, password: 'StrongP@ssw0rd!' })
      .expect(200);
    return login.body.accessToken as string;
  }
  const rent = (accessToken = token) =>
    request(app.getHttpServer())
      .post(`/movies/${movieId}/rent`)
      .auth(accessToken, { type: 'bearer' });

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
    token = await signUp('payments@example.com', '12345678901');
    otherToken = await signUp('other@example.com', '10987654321');
  });
  beforeEach(async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.movie.upsert({
      where: { id: movieId },
      create: { id: movieId, title: 'Movie', priceCents: 1500 },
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

  it('creates only one charge for simultaneous requests and returns the same pending Pix', async () => {
    const [first, second] = await Promise.all([rent(), rent()]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    expect(first.body.id).toBe(second.body.id);
    const repeat = await rent().expect(200);
    expect(repeat.body).toMatchObject({
      id: first.body.id,
      rentalId: first.body.rentalId,
      pixCode: 'pix-test',
      amountCents: 1500,
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(first.body.id, 1500);
  });

  it('does not create a duplicate charge when confirmation and a new request race', async () => {
    const first = await rent().expect(201);
    const repository = app.get(PaymentsRepository);
    const [response] = await Promise.all([
      rent(),
      repository.applyNotification({
        paymentId: first.body.id,
        gatewayId: `pi_${first.body.id}`,
        amount: 1500,
        currency: 'brl',
        paid: true,
      }),
    ]);

    expect([200, 409]).toContain(response.status);
    expect(create).toHaveBeenCalledTimes(1);
    expect(await prisma.payment.count()).toBe(1);
    const payment = await prisma.payment.findUniqueOrThrow({
      where: { id: first.body.id },
      include: { rental: true },
    });
    expect(payment.status).toBe('PAID');
    expect(
      payment.rental.endsAt!.getTime() - payment.rental.startsAt!.getTime(),
    ).toBe(72 * 60 * 60 * 1000);
  });

  it('lets different users rent independently and protects their payments', async () => {
    const first = await rent().expect(201);
    const second = await rent(otherToken).expect(201);
    expect(first.body.id).not.toBe(second.body.id);
    await request(app.getHttpServer())
      .get(`/payments/${first.body.id}`)
      .auth(otherToken, { type: 'bearer' })
      .expect(404);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('isolates history across accounts, combines filters and orders equal timestamps by ID', async () => {
    const first = await rent().expect(201);
    const other = await rent(otherToken).expect(201);
    const secondMovieId = '00000000-0000-4000-8000-000000000001';
    await prisma.movie.upsert({
      where: { id: secondMovieId },
      create: { id: secondMovieId, title: 'Other', priceCents: 1200 },
      update: {},
    });
    const second = await request(app.getHttpServer())
      .post(`/movies/${secondMovieId}/rent`)
      .auth(token, { type: 'bearer' })
      .send({ paymentId: other.body.id })
      .expect(201);
    expect(second.body.id).not.toBe(other.body.id);
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    await prisma.payment.updateMany({
      where: { id: { in: [first.body.id, second.body.id] } },
      data: { createdAt },
    });
    await prisma.payment.update({
      where: { id: first.body.id },
      data: { status: 'PAID' },
    });

    const history = await request(app.getHttpServer())
      .get('/payments')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(history.body.map((item: { id: string }) => item.id)).toEqual(
      [first.body.id, second.body.id].sort().reverse(),
    );
    expect(history.body[0]).not.toHaveProperty('gatewayTradeNo');
    const filtered = await request(app.getHttpServer())
      .get('/payments')
      .query({ movieId, status: 'PAID' })
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(filtered.body).toHaveLength(1);
    expect(filtered.body[0].id).toBe(first.body.id);
    const empty = await request(app.getHttpServer())
      .get('/payments')
      .query({ movieId, status: 'FAILED' })
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(empty.body).toEqual([]);
    const otherHistory = await request(app.getHttpServer())
      .get('/payments')
      .auth(otherToken, { type: 'bearer' })
      .expect(200);
    expect(otherHistory.body.map((item: { id: string }) => item.id)).toEqual([
      other.body.id,
    ]);
    await request(app.getHttpServer())
      .get(`/payments/${other.body.id}`)
      .auth(token, { type: 'bearer' })
      .expect(404);
  });

  it('rejects invalid filters and tokens and documents the history contract', async () => {
    for (const query of [
      { status: 'INVALID' },
      { movieId: 'invalid' },
      { extra: 'value' },
    ]) {
      await request(app.getHttpServer())
        .get('/payments')
        .query(query)
        .auth(token, { type: 'bearer' })
        .expect(400);
    }
    await request(app.getHttpServer()).get('/payments').expect(401);
    await request(app.getHttpServer())
      .get('/payments')
      .auth('invalid', { type: 'bearer' })
      .expect(401);
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().addBearerAuth().build(),
    );
    const operation = document.paths['/payments'].get!;
    expect(operation.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'status', in: 'query' }),
        expect.objectContaining({ name: 'movieId', in: 'query' }),
      ]),
    );
    expect(operation.responses).toEqual(
      expect.objectContaining({
        '200': expect.anything(),
        '400': expect.anything(),
        '401': expect.anything(),
      }),
    );
    expect(operation.security).toEqual([{ bearer: [] }]);
  });

  it('keeps an uncertain charge identifiable and does not retry the gateway', async () => {
    create.mockRejectedValue(new Error('timeout'));
    const first = await rent().expect(503);
    const repeat = await rent().expect(200);
    expect(repeat.body).toMatchObject({
      id: first.body.paymentId,
      status: 'PENDING',
      pixCode: null,
    });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('allows a new charge after a definitive rejection', async () => {
    create.mockRejectedValueOnce(new PaymentRejectedError('invalid'));
    const failed = await rent().expect(502);
    expect(
      (
        await prisma.payment.findUniqueOrThrow({
          where: { id: failed.body.paymentId },
        })
      ).status,
    ).toBe('FAILED');
    await rent().expect(201);
  });

  it('blocks a paid rental until it expires', async () => {
    const first = await rent().expect(201);
    await prisma.payment.update({
      where: { id: first.body.id },
      data: {
        status: 'PAID',
        rental: {
          update: {
            startsAt: new Date(Date.now() - 1000),
            endsAt: new Date(Date.now() + 100000),
          },
        },
      },
    });
    await rent().expect(409);
    await prisma.rental.update({
      where: { id: first.body.rentalId },
      data: {
        startsAt: new Date(Date.now() - 200000),
        endsAt: new Date(Date.now() - 100000),
      },
    });
    await rent().expect(201);
  });

  it('rejects missing authentication, invalid and unknown movie IDs', async () => {
    await request(app.getHttpServer())
      .post(`/movies/${movieId}/rent`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/movies/invalid/rent')
      .auth(token, { type: 'bearer' })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/movies/${randomUUID()}/rent`)
      .auth(token, { type: 'bearer' })
      .expect(404);
    const suppliedId = randomUUID();
    const result = await rent()
      .send({ paymentId: suppliedId, amountCents: 1 })
      .expect(201);
    expect(result.body.id).not.toBe(suppliedId);
    expect(result.body.amountCents).toBe(1500);
    await request(app.getHttpServer())
      .post('/payments')
      .auth(token, { type: 'bearer' })
      .expect(404);
  });
});
