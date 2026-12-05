import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { setupSwagger } from '../../src/swagger.js';

describe('OpenAPI delivery', () => {
  it('serves Swagger and describes every route and its authentication', async () => {
    process.env.JWT_SECRET = 'test-secret';
    process.env.STRIPE_SECRET_KEY = 'sk_test_example';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_example';
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();
    const app = module.createNestApplication();
    setupSwagger(app);
    await app.init();

    try {
      const page = await request(app.getHttpServer()).get('/docs/').expect(200);
      expect(page.text).toContain('name="viewport" content="width=device-width, initial-scale=1"');
      await request(app.getHttpServer())
        .get('/docs/swagger-ui.css')
        .expect(200);
      await request(app.getHttpServer())
        .get('/docs/swagger-ui-bundle.js')
        .expect(200);
      await request(app.getHttpServer())
        .get('/docs/swagger-ui-standalone-preset.js')
        .expect(200);
      const { body } = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200);
      expect(Object.keys(body.paths).sort()).toEqual([
        '/auth/signin',
        '/auth/signup',
        '/health',
        '/movies',
        '/movies/{id}/rent',
        '/payments',
        '/payments/{id}',
        '/webhooks/stripe',
      ]);
      expect(body.paths['/movies/{id}/rent'].post.security).toBeDefined();
      expect(body.paths['/payments'].get.security).toBeDefined();
      expect(body.paths['/webhooks/stripe'].post.parameters).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'Stripe-Signature', required: true }),
        ]),
      );
      expect(
        body.paths['/webhooks/stripe'].post.requestBody.content[
          'application/json'
        ].schema.example,
      ).toBeDefined();
      expect(
        body.components.schemas.PaymentResponseDto.properties.pixCode.example,
      ).toBeDefined();
      expect(Object.keys(body.paths['/health'].get.responses)).toEqual(
        expect.arrayContaining(['200', '503']),
      );
    } finally {
      await app.close();
    }
  });
});
