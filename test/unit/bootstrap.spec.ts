import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createServer } from 'node:net';
import request from 'supertest';
import Stripe from 'stripe';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const webhookSecret = 'whsec_bootstrap_test';
let app: INestApplication | undefined;
let port: number;

async function availablePort() {
  for (let port = 3000; port <= 3099; port++) {
    const server = createServer();
    const available = await new Promise<boolean>((resolve) => {
      server.once('error', () => resolve(false));
      server.listen(port, '127.0.0.1', () => {
        server.close(() => resolve(true));
      });
    });
    if (available) {
      return port;
    }
  }
  throw new Error('No available test port');
}

async function startApplication() {
  const port = await availablePort();
  vi.stubEnv('PORT', String(port));
  vi.stubEnv('DATABASE_URL', 'postgresql://test:test@localhost:5432/test');
  vi.stubEnv('JWT_SECRET', 'bootstrap-test-secret');
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_bootstrap');
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', webhookSecret);
  const create = NestFactory.create.bind(NestFactory);
  vi.spyOn(NestFactory, 'create').mockImplementation((async (...args: unknown[]) => {
    app = await Reflect.apply(create, NestFactory, args);
    return app;
  }) as typeof NestFactory.create);

  await import('../../src/main.js');
  await vi.waitFor(() => expect(app?.getHttpServer()?.listening).toBe(true));
  return port;
}

afterAll(async () => {
  await app?.close();
  app = undefined;
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('application bootstrap', () => {
  beforeAll(async () => {
    port = await startApplication();
  });

  it('starts the real application with Swagger and global request validation', async () => {
    const server = request(`http://127.0.0.1:${port}`);

    await server.get('/docs-json').expect(200);
    await server
      .post('/auth/signup')
      .send({
        name: 'Example User',
        cpf: '12345678901',
        email: 'user@example.com',
        password: 'StrongP@ssw0rd!',
        unexpected: true,
      })
      .expect(400);
  });

  it('preserves the raw request body for Stripe signature verification', async () => {
    const payload = JSON.stringify({ type: 'customer.created', livemode: false });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: webhookSecret,
    });

    await request(`http://127.0.0.1:${port}`)
      .post('/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .set('Stripe-Signature', signature)
      .send(payload)
      .expect(200, 'success');
  });
});
