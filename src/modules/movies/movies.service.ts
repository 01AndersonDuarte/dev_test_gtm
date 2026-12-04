import { Injectable, NotFoundException } from '@nestjs/common';

import { MoviesRepository } from './movies.repository.js';
import { PaymentsService } from '../payments/payments.service.js';

@Injectable()
export class MoviesService {
  constructor(
    private readonly moviesRepository: MoviesRepository,
    private readonly payments: PaymentsService,
  ) {}

  async rent(movieId: string, userId: string) {
    const movie = await this.moviesRepository.find(movieId);
    if (!movie) throw new NotFoundException('Filme não encontrado');
    return this.payments.create({
      movieId,
      userId,
      amountCents: movie.priceCents,
    });
  }

  listMovies() {
    return this.moviesRepository.listMovies();
  }
}
