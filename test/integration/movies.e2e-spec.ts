import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

describe('movie catalog and persistence', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'integration-test-secret';
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  it('exposes the two movies inserted by the migration', async () => {
    const response = await request(app.getHttpServer())
      .get('/movies')
      .expect(200);

    expect(response.body).toEqual([
      {
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Maré Alta',
        priceCents: 1200,
      },
      {
        id: '00000000-0000-4000-8000-000000000002',
        title: 'Horizonte',
        priceCents: 1500,
      },
    ]);
  });

  it('returns an empty array when the catalog is empty', async () => {
    await prisma.payment.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.movie.deleteMany();

    const response = await request(app.getHttpServer())
      .get('/movies')
      .expect(200);
    expect(response.body).toEqual([]);
  });
});
