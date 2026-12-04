import { ConflictException, Injectable } from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MoviesRepository } from '../movies/movies.repository.js';
import { findAvailableMovie } from './payment-availability.js';
import { applyPaymentNotification } from './payment-notification.persistence.js';
import type { PaymentNotification } from '../payment-gateway/contracts/payment-gateway.js';
import type { CreatePaymentDto } from './dto/create-payment.dto.js';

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
      return await this.prisma.$transaction((tx) =>
        this.reserveInTransaction(tx, input, userId),
      );
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2002'
      ) {
        throw error;
      }

      const payment = await this.find(input.paymentId, userId);
      if (payment && payment.movieId === input.movieId) {
        return { payment, created: false };
      }
      throw new ConflictException('Referência já utilizada');
    }
  }

  private async reserveInTransaction(
    tx: Prisma.TransactionClient,
    input: CreatePaymentDto,
    userId: string,
  ) {
    await tx.$queryRaw`SELECT id FROM "Movie" WHERE id = ${input.movieId}::uuid FOR UPDATE`;
    const existing = await tx.payment.findUnique({
      where: { id: input.paymentId },
    });

    if (existing) {
      if (existing.userId !== userId || existing.movieId !== input.movieId) {
        throw new ConflictException('Referência já utilizada');
      }
      return { payment: existing, created: false };
    }

    const movie = await findAvailableMovie(this.movies, tx, input.movieId);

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
  }

  async applyNotification(notification: PaymentNotification) {
    await this.prisma.$transaction((tx) =>
      applyPaymentNotification(tx, notification),
    );
  }

  async saveGateway(id: string, gatewayTradeNo: string, pixCode: string) {
    await this.prisma.payment.updateMany({
      where: {
        id,
        status: 'PENDING',
        OR: [{ gatewayTradeNo: null }, { gatewayTradeNo }],
      },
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
