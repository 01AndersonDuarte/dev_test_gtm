import { ConflictException, NotFoundException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import type { MoviesRepository } from '../movies/movies.repository.js';

export async function findAvailableMovie(
  movies: MoviesRepository,
  tx: Prisma.TransactionClient,
  movieId: string,
) {
  const movie = (await movies.listMovies(new Date(), tx)).find(
    (item) => item.id === movieId,
  );
  if (!movie) {
    throw new NotFoundException('Filme não encontrado');
  }
  if (movie.availableCopies <= 0) {
    throw new ConflictException('Filme indisponível');
  }

  return movie;
}
