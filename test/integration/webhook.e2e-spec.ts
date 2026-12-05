import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import Stripe from 'stripe';

import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { PaymentsRepository } from '../../src/modules/payments/payments.repository.js';

const webhookSecret = 'whsec_integration';
const movieId = '00000000-0000-4000-8000-000000000002';
const userId = '20000000-0000-4000-8000-000000000001';

function eventFor(paymentId: string, type = 'payment_intent.succeeded') {
  return {
    id: 'evt_test',
    object: 'event',
    livemode: false,
    type,
    data: {
      object: {
        id: 'pi_test',
        object: 'payment_intent',
        livemode: false,
        amount: 1500,
        amount_received: type === 'payment_intent.succeeded' ? 1500 : 0,
        currency: 'brl',
        metadata: { paymentId },
        payment_method_types: ['pix'],
      },
    },
  };
}

describe('Stripe webhook', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'integration-test-secret';
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication({ rawBody: true });
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: {
        id: userId,
        name: 'Test',
        cpf: '12345678901',
        email: 'webhook@example.com',
        password: 'hash',
      },
    });
  });

  beforeEach(async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.movie.upsert({
      where: { id: movieId },
      create: { id: movieId, title: 'Movie', priceCents: 1500 },
      update: { priceCents: 1500 },
    });
  });

  afterAll(async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  async function createPayment() {
    const id = randomUUID();
    await prisma.payment.create({
      data: {
        id,
        rental: { create: { userId, movieId } },
        amountCents: 1500,
        status: 'PENDING',
      },
    });
    return id;
  }

  function sendEvent(event: object, secret = webhookSecret) {
    const payload = JSON.stringify(event);
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret,
    });
    return request(app.getHttpServer())
      .post('/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .set('Stripe-Signature', signature)
      .send(payload);
  }

  it('applies the first authenticated success once and keeps it for 72 hours', async () => {
    const id = await createPayment();
    const event = eventFor(id);
    const results = await Promise.all([sendEvent(event), sendEvent(event)]);
    expect(results.map((result) => result.status)).toEqual([200, 200]);
    const payment = await prisma.payment.findUniqueOrThrow({
      where: { id },
      include: { rental: true },
    });
    expect(payment.status).toBe('PAID');
    expect(payment.gatewayTradeNo).toBe('pi_test');
    expect(
      payment.rental.endsAt!.getTime() - payment.rental.startsAt!.getTime(),
    ).toBe(72 * 60 * 60 * 1000);
    await sendEvent(eventFor(id, 'payment_intent.canceled')).expect(200);
    expect(
      await prisma.payment.findUniqueOrThrow({
        where: { id },
        include: { rental: true },
      }),
    ).toEqual(payment);
  });

  it.each(['payment_intent.payment_failed', 'payment_intent.canceled'])(
    'ends the attempt for %s and ignores later success',
    async (type) => {
      const id = await createPayment();
      await sendEvent(eventFor(id, type)).expect(200);
      await sendEvent(eventFor(id)).expect(200);
      const payment = await prisma.payment.findUniqueOrThrow({
        where: { id },
        include: { rental: true },
      });
      expect(payment.status).toBe('FAILED');
      expect(payment.rental.startsAt).toBeNull();
      expect(payment.rental.endsAt).toBeNull();
    },
  );

  it('rejects bad signatures and inconsistent payment details', async () => {
    const id = await createPayment();
    await sendEvent(eventFor(id), 'whsec_other').expect(401);
    const invalid = eventFor(id);
    invalid.data.object.amount = 1400;
    invalid.data.object.amount_received = 1400;
    await sendEvent(invalid).expect(409);
    await sendEvent(eventFor(randomUUID())).expect(404);
    expect(
      (await prisma.payment.findUniqueOrThrow({ where: { id } })).status,
    ).toBe('PENDING');
  });
  it('preserves an early terminal event when the creation response arrives later', async () => {
    const id = await createPayment();
    await sendEvent(eventFor(id)).expect(200);
    const repository = app.get(PaymentsRepository);

    await repository.saveGateway(id, 'pi_other', 'late-pix');

    const payment = await prisma.payment.findUniqueOrThrow({ where: { id } });
    expect(payment.status).toBe('PAID');
    expect(payment.gatewayTradeNo).toBe('pi_test');
    expect(payment.pixCode).toBeNull();
  });

  it('rejects a signed event for a different gateway identifier', async () => {
    const id = await createPayment();
    await prisma.payment.update({
      where: { id },
      data: { gatewayTradeNo: 'pi_other' },
    });

    await sendEvent(eventFor(id)).expect(409);

    expect(
      (await prisma.payment.findUniqueOrThrow({ where: { id } })).status,
    ).toBe('PENDING');
  });

  it('rejects a different currency without changing the payment or rental', async () => {
    const id = await createPayment();
    const event = eventFor(id);
    event.data.object.currency = 'usd';

    await sendEvent(event).expect(409);

    const payment = await prisma.payment.findUniqueOrThrow({
      where: { id },
      include: { rental: true },
    });
    expect(payment.status).toBe('PENDING');
    expect(payment.gatewayTradeNo).toBeNull();
    expect(payment.rental.startsAt).toBeNull();
    expect(payment.rental.endsAt).toBeNull();
  });

  it('allows a new rental after a signed failure and after a confirmed rental expires', async () => {
    const repository = app.get(PaymentsRepository);
    const first = await createPayment();
    await sendEvent(eventFor(first, 'payment_intent.payment_failed')).expect(200);

    const next = await repository.reserve({ userId, movieId, amountCents: 1500 });
    expect(next.created).toBe(true);
    const confirmation = eventFor(next.payment.id);
    confirmation.data.object.id = 'pi_next';
    await sendEvent(confirmation).expect(200);
    await expect(repository.reserve({ userId, movieId, amountCents: 1500 }))
      .rejects.toMatchObject({ status: 409 });

    await prisma.rental.update({
      where: { id: next.payment.rentalId },
      data: {
        startsAt: new Date('2020-01-01T00:00:00.000Z'),
        endsAt: new Date('2020-01-04T00:00:00.000Z'),
      },
    });
    const renewed = await repository.reserve({ userId, movieId, amountCents: 1500 });
    expect(renewed.created).toBe(true);
    expect(renewed.payment.id).not.toBe(next.payment.id);
  });
});
