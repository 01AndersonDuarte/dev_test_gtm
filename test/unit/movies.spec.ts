import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';

import { MoviesController } from '../../src/modules/movies/movies.controller.js';
import { MoviesRepository } from '../../src/modules/movies/movies.repository.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

describe('movie catalog', () => {
  it('returns catalog quantities after subtracting occupied copies', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValue([
        {
          id: 'one',
          title: 'Movie',
          priceCents: 1200,
          totalCopies: 2,
          _count: { payments: 1 },
        },
      ]);
    const repository = new MoviesRepository({
      movie: { findMany },
    } as unknown as PrismaService);
    const now = new Date('2026-12-03T12:00:00Z');

    expect(await repository.listMovies(now)).toEqual([
      {
        id: 'one',
        title: 'Movie',
        priceCents: 1200,
        totalCopies: 2,
        availableCopies: 1,
      },
    ]);
    expect(
      findMany.mock.calls[0][0].include._count.select.payments.where,
    ).toEqual({
      OR: [{ status: 'PENDING' }, { status: 'PAID', endsAt: { gt: now } }],
    });
  });

  it('passes the current instant to the repository', async () => {
    vi.useFakeTimers();
    const now = new Date('2026-12-03T12:00:00Z');
    vi.setSystemTime(now);
    const listMovies = vi.fn().mockResolvedValue([]);
    const controller = new MoviesController({
      listMovies,
    } as unknown as MoviesRepository);

    expect(await controller.listMovies()).toEqual([]);
    expect(listMovies).toHaveBeenCalledWith(now);
    vi.useRealTimers();
  });
});
