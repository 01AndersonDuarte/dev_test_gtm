import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MoviesRepository } from '../movies/movies.repository.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Injectable()
export class PaymentsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly movies: MoviesRepository,
  ) {}

  async find(id: string, userId: string) {
    return this.prisma.payment.findFirst({ where: { id, userId } });
  }

  async reserve(input: CreatePaymentDto, userId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Movie" WHERE id = ${input.movieId}::uuid FOR UPDATE`;
        const existing = await tx.payment.findUnique({
          where: { id: input.paymentId },
        });
        if (existing) {
          if (
            existing.userId !== userId ||
            existing.movieId !== input.movieId
          ) {
            throw new ConflictException('Referência já utilizada');
          }
          return { payment: existing, created: false };
        }
        const movie = (await this.movies.listMovies(new Date(), tx)).find(
          (item) => item.id === input.movieId,
        );
        if (!movie) throw new NotFoundException('Filme não encontrado');
        if (movie.availableCopies <= 0)
          throw new ConflictException('Filme indisponível');
        const payment = await tx.payment.create({
          data: {
            id: input.paymentId,
            movieId: input.movieId,
            userId,
            amountCents: movie.priceCents,
            status: 'PENDING',
          },
        });
        return { payment, created: true };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const payment = await this.find(input.paymentId, userId);
        if (payment && payment.movieId === input.movieId)
          return { payment, created: false };
        throw new ConflictException('Referência já utilizada');
      }
      throw error;
    }
  }

  async saveGateway(id: string, gatewayTradeNo: string, pixCode: string) {
    await this.prisma.payment.updateMany({
      where: { id, status: 'PENDING' },
      data: { gatewayTradeNo, pixCode },
    });
  }

  async fail(id: string) {
    await this.prisma.payment.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: 'FAILED' },
    });
  }
}
