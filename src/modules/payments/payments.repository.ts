import { ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  applyPaymentNotification,
  lockRental,
} from './payment-transactions.js';
import type { PaymentNotification } from './payment-notification.js';
import type { PaymentFiltersDto } from './dto/payment-filters.dto.js';

export type RentalRequest = {
  movieId: string;
  userId: string;
  amountCents: number;
};

@Injectable()
export class PaymentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  find(id: string, userId: string) {
    return this.prisma.payment.findFirst({
      where: { id, rental: { userId } },
      include: { rental: true },
    });
  }

  list(userId: string, filters: PaymentFiltersDto) {
    return this.prisma.payment.findMany({
      where: {
        rental: { userId, movieId: filters.movieId },
        status: filters.status,
      },
      include: { rental: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  reserve(input: RentalRequest) {
    return this.prisma.$transaction(async (tx) => {
      await lockRental(tx, input.userId, input.movieId);
      return this.reserveInTransaction(tx, input);
    });
  }

  private async reserveInTransaction(
    tx: Prisma.TransactionClient,
    input: RentalRequest,
  ) {
    const owner = { userId: input.userId, movieId: input.movieId };
    const active = await tx.rental.findFirst({
      where: { ...owner, endsAt: { gt: new Date() } },
    });
    if (active) throw new ConflictException('Filme já alugado pelo titular');

    const pending = await tx.payment.findFirst({
      where: { status: 'PENDING', rental: owner },
      include: { rental: true },
      orderBy: { createdAt: 'desc' },
    });
    if (pending) return { payment: pending, created: false };

    const payment = await tx.payment.create({
      data: {
        id: randomUUID(),
        rental: { create: owner },
        amountCents: input.amountCents,
        status: 'PENDING',
      },
      include: { rental: true },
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
