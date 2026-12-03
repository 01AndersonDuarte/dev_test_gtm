import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class MoviesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listMovies(now: Date, client: Prisma.TransactionClient = this.prisma) {
    const movies = await client.movie.findMany({
      orderBy: { id: 'asc' },
      include: {
        _count: {
          select: {
            payments: {
              where: {
                OR: [
                  { status: 'PENDING' },
                  { status: 'PAID', endsAt: { gt: now } },
                ],
              },
            },
          },
        },
      },
    });

    return movies.map(({ _count, ...movie }) => ({
      ...movie,
      availableCopies: movie.totalCopies - _count.payments,
    }));
  }
}
