import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { MoviesController } from '../../src/modules/movies/movies.controller.js';
import { MoviesRepository } from '../../src/modules/movies/movies.repository.js';
import { MoviesService } from '../../src/modules/movies/movies.service.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

describe('movie catalog', () => {
  it('returns titles and prices in stable order', async () => {
    const movies = [{ id: 'one', title: 'Movie', priceCents: 1200 }];
    const findMany = vi.fn().mockResolvedValue(movies);
    const repository = new MoviesRepository({
      movie: { findMany },
    } as unknown as PrismaService);
    const controller = new MoviesController(new MoviesService(repository));

    expect(await controller.listMovies()).toEqual(movies);
    expect(findMany).toHaveBeenCalledWith({ orderBy: { id: 'asc' } });
  });
});
