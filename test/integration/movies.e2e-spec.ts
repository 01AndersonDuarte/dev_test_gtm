import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../../src/app.module.js';
import { MoviesRepository } from '../../src/modules/movies/movies.repository.js';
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
    await prisma.wallet.deleteMany();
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
        totalCopies: 2,
        availableCopies: 2,
      },
      {
        id: '00000000-0000-4000-8000-000000000002',
        title: 'Horizonte',
        priceCents: 1500,
        totalCopies: 1,
        availableCopies: 1,
      },
    ]);
  });

  it('counts pending and unexpired paid rentals through the exact end instant', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Test',
        cpf: '12345678901',
        email: 'movies@example.com',
        password: 'hash',
      },
    });
    const movieId = '00000000-0000-4000-8000-000000000001';
    const endsAt = new Date('2026-12-05T12:00:00Z');
    await prisma.payment.createMany({
      data: [
        {
          id: '10000000-0000-4000-8000-000000000001',
          movieId,
          userId: user.id,
          amountCents: 1200,
          status: 'PENDING',
        },
        {
          id: '10000000-0000-4000-8000-000000000002',
          movieId,
          userId: user.id,
          amountCents: 1200,
          status: 'PAID',
          startsAt: new Date('2026-12-02T12:00:00Z'),
          endsAt,
        },
        {
          id: '10000000-0000-4000-8000-000000000003',
          movieId,
          userId: user.id,
          amountCents: 1200,
          status: 'FAILED',
        },
      ],
    });
    const repository = app.get(MoviesRepository);

    expect(
      (await repository.listMovies(new Date(endsAt.getTime() - 1)))[0]
        .availableCopies,
    ).toBe(0);
    expect((await repository.listMovies(endsAt))[0].availableCopies).toBe(1);
  });

  it('returns an empty array when the catalog is empty', async () => {
    await prisma.payment.deleteMany();
    await prisma.movie.deleteMany();

    const response = await request(app.getHttpServer())
      .get('/movies')
      .expect(200);
    expect(response.body).toEqual([]);
  });
});
