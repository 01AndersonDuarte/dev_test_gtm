import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class MoviesRepository {
  constructor(private readonly prisma: PrismaService) {}

  find(id: string) {
    return this.prisma.movie.findUnique({ where: { id } });
  }

  listMovies() {
    return this.prisma.movie.findMany({ orderBy: { id: 'asc' } });
  }
}
