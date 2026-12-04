import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Payment, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const RENTAL_DURATION_MS = 72 * 60 * 60 * 1000;

export interface PixNotification {
  paymentId: string;
  gatewayId: string;
  amount: number;
  currency: string;
  paid: boolean;
}

@Injectable()
export class StripeWebhookRepository {
  constructor(private readonly prisma: PrismaService) {}

  async apply(notification: PixNotification) {
    await this.prisma.$transaction(async (tx) => {
      await this.updatePayment(tx, notification);
    });
  }

  private async updatePayment(
    tx: Prisma.TransactionClient,
    notification: PixNotification,
  ) {
    await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${notification.paymentId}::uuid FOR UPDATE`;
    const payment = await tx.payment.findUnique({
      where: { id: notification.paymentId },
    });

    if (!payment) {
      throw new NotFoundException('Pagamento não encontrado');
    }
    this.validatePayment(payment, notification);
    if (payment.status !== 'PENDING') {
      return;
    }

    await this.persistTransition(tx, payment, notification);
  }

  private async persistTransition(
    tx: Prisma.TransactionClient,
    payment: Payment,
    notification: PixNotification,
  ) {
    const startsAt = notification.paid ? new Date() : null;
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        gatewayTradeNo: notification.gatewayId,
        status: notification.paid ? 'PAID' : 'FAILED',
        pixCode: notification.paid ? payment.pixCode : null,
        checkoutUrl: notification.paid ? payment.checkoutUrl : null,
        startsAt,
        endsAt: startsAt
          ? new Date(startsAt.getTime() + RENTAL_DURATION_MS)
          : null,
      },
    });
  }

  private validatePayment(payment: Payment, notification: PixNotification) {
    if (
      payment.amountCents !== notification.amount ||
      notification.currency !== 'brl' ||
      (payment.gatewayTradeNo &&
        payment.gatewayTradeNo !== notification.gatewayId)
    ) {
      throw new ConflictException('Dados do pagamento divergentes');
    }
  }
}
