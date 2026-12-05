import { ConflictException, NotFoundException } from '@nestjs/common';

import type { Payment, Prisma } from '../../generated/prisma/client.js';
import type { PaymentNotification } from './payment-notification.js';

const RENTAL_DURATION_MS = 72 * 60 * 60 * 1000;

export async function applyPaymentNotification(
  tx: Prisma.TransactionClient,
  notification: PaymentNotification,
) {
  await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${notification.paymentId}::uuid FOR UPDATE`;
  const payment = await tx.payment.findUnique({
    where: { id: notification.paymentId },
    include: { rental: true },
  });

  if (!payment) {
    throw new NotFoundException('Pagamento não encontrado');
  }
  await lockRental(tx, payment.rental.userId, payment.rental.movieId);
  validatePayment(payment, notification);
  if (payment.status !== 'PENDING') {
    return;
  }

  await persistTransition(tx, payment, notification);
}

async function persistTransition(
  tx: Prisma.TransactionClient,
  payment: Payment,
  notification: PaymentNotification,
) {
  const startsAt = notification.paid ? new Date() : null;
  await tx.payment.update({
    where: { id: payment.id },
    data: {
      gatewayTradeNo: notification.gatewayId,
      status: notification.paid ? 'PAID' : 'FAILED',
      pixCode: notification.paid ? payment.pixCode : null,
      checkoutUrl: notification.paid ? payment.checkoutUrl : null,
    },
  });
  if (startsAt) {
    await tx.rental.updateMany({
      where: { id: payment.rentalId, startsAt: null },
      data: {
        startsAt,
        endsAt: new Date(startsAt.getTime() + RENTAL_DURATION_MS),
      },
    });
  }
}

function validatePayment(payment: Payment, notification: PaymentNotification) {
  if (
    payment.amountCents !== notification.amount ||
    notification.currency !== 'brl' ||
    (payment.gatewayTradeNo &&
      payment.gatewayTradeNo !== notification.gatewayId)
  ) {
    throw new ConflictException('Dados do pagamento divergentes');
  }
}

export async function lockRental(
  tx: Prisma.TransactionClient,
  userId: string,
  movieId: string,
) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId + ':' + movieId}, 0))::text`;
}
