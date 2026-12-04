import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { MoviesController } from '../../src/modules/movies/movies.controller.js';
import { MoviesRepository } from '../../src/modules/movies/movies.repository.js';
import { MoviesService } from '../../src/modules/movies/movies.service.js';
import type { PaymentsService } from '../../src/modules/payments/payments.service.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

describe('movie catalog', () => {
  it('returns titles and prices in stable order', async () => {
    const movies = [{ id: 'one', title: 'Movie', priceCents: 1200 }];
    const findMany = vi.fn().mockResolvedValue(movies);
    const repository = new MoviesRepository({
      movie: { findMany },
    } as unknown as PrismaService);
    const controller = new MoviesController(
      new MoviesService(repository, {} as PaymentsService),
    );

    expect(await controller.listMovies()).toEqual(movies);
    expect(findMany).toHaveBeenCalledWith({ orderBy: { id: 'asc' } });
  });
});

describe('movie rental', () => {
  const movie = { id: 'movie', title: 'Movie', priceCents: 1200 };
  const user = { id: 'user', email: 'user@example.com' };

  it('loads the movie price and delegates charge creation', async () => {
    const find = vi.fn().mockResolvedValue(movie);
    const create = vi
      .fn()
      .mockResolvedValue({ created: true, payment: { id: 'payment' } });
    const service = new MoviesService(
      { find } as unknown as MoviesRepository,
      { create } as unknown as PaymentsService,
    );
    expect(await service.rent(movie.id, user.id)).toEqual({
      created: true,
      payment: { id: 'payment' },
    });
    expect(create).toHaveBeenCalledWith({
      movieId: movie.id,
      userId: user.id,
      amountCents: 1200,
    });
  });

  it('rejects unknown movies without creating a charge', async () => {
    const create = vi.fn();
    const service = new MoviesService(
      { find: vi.fn().mockResolvedValue(null) } as unknown as MoviesRepository,
      { create } as unknown as PaymentsService,
    );
    await expect(service.rent('missing', user.id)).rejects.toMatchObject({
      status: 404,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'returns the payment with the appropriate status when created is %s',
    async (created) => {
      const rent = vi
        .fn()
        .mockResolvedValue({ created, payment: { id: 'payment' } });
      const controller = new MoviesController({
        rent,
      } as unknown as MoviesService);
      const response = { status: vi.fn() };
      expect(
        await controller.rent({}, movie.id, user, response as never),
      ).toEqual({ id: 'payment' });
      expect(response.status).toHaveBeenCalledWith(created ? 201 : 200);
    },
  );

  it.each([{ paymentId: 'unwanted' }, [], 'invalid'])(
    'rejects non-empty or invalid request bodies',
    async (body) => {
      const rent = vi.fn();
      const controller = new MoviesController({
        rent,
      } as unknown as MoviesService);
      await expect(
        controller.rent(body, movie.id, user, {} as never),
      ).rejects.toMatchObject({ status: 400 });
      expect(rent).not.toHaveBeenCalled();
    },
  );

  it('finds a movie by ID through the repository', async () => {
    const findUnique = vi.fn().mockResolvedValue(movie);
    const repository = new MoviesRepository({
      movie: { findUnique },
    } as unknown as PrismaService);
    expect(await repository.find(movie.id)).toEqual(movie);
    expect(findUnique).toHaveBeenCalledWith({ where: { id: movie.id } });
  });
});
