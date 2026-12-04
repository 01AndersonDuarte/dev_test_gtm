import { Injectable } from '@nestjs/common';

import { MoviesRepository } from './movies.repository.js';

@Injectable()
export class MoviesService {
  constructor(private readonly moviesRepository: MoviesRepository) {}

  listMovies() {
    return this.moviesRepository.listMovies(new Date());
  }
}
