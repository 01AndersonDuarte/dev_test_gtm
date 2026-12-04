import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MovieResponseDto } from './dto/movie-response.dto.js';
import { MoviesService } from './movies.service.js';

@ApiTags('movies')
@Controller('movies')
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista filmes e cópias disponíveis' })
  @ApiOkResponse({ type: MovieResponseDto, isArray: true })
  listMovies() {
    return this.movies.listMovies();
  }
}
