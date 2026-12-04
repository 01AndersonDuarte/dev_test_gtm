import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';

import { applyPaymentNotification } from '../../src/modules/payments/payment-notification.persistence.js';
import type { Prisma } from '../../src/generated/prisma/client.js';

const notification = {
  paymentId: 'id',
  gatewayId: 'pi_test',
  amount: 1200,
  currency: 'brl',
  paid: true,
};
const pending = {
  id: 'id',
  rentalId: 'rental',
  rental: { userId: 'user', movieId: 'movie' },
  amountCents: 1200,
  gatewayTradeNo: null,
  status: 'PENDING',
  pixCode: 'pix',
  checkoutUrl: null,
};

function setup(payment: unknown = pending) {
  const tx = {
    $queryRaw: vi.fn(),
    rental: { updateMany: vi.fn() },
    payment: {
      findUnique: vi.fn().mockResolvedValue(payment),
      update: vi.fn(),
    },
  };
  return {
    repository: {
      apply: (event: typeof notification) =>
        applyPaymentNotification(
          tx as unknown as Prisma.TransactionClient,
          event,
        ),
    },
    tx,
  };
}

describe('webhook persistence', () => {
  it('starts a rental for exactly 72 hours on the first success', async () => {
    const { repository, tx } = setup();
    await repository.apply(notification);

    const data = tx.payment.update.mock.calls[0][0].data;
    expect(data.status).toBe('PAID');
    expect(data.gatewayTradeNo).toBe('pi_test');
    const dates = tx.rental.updateMany.mock.calls[0][0].data;
    expect(dates.endsAt.getTime() - dates.startsAt.getTime()).toBe(
      72 * 60 * 60 * 1000,
    );
  });

  it('clears the Pix on failure and preserves terminal states', async () => {
    const { repository, tx } = setup();
    await repository.apply({ ...notification, paid: false });
    expect(tx.payment.update.mock.calls[0][0].data).toMatchObject({
      status: 'FAILED',
      pixCode: null,
    });

    expect(tx.rental.updateMany).not.toHaveBeenCalled();
    const terminal = setup({
      ...pending,
      status: 'PAID',
      gatewayTradeNo: 'pi_test',
    });
    await terminal.repository.apply(notification);
    expect(terminal.tx.payment.update).not.toHaveBeenCalled();
  });

  it('rejects unknown and inconsistent payments', async () => {
    await expect(
      setup(null).repository.apply(notification),
    ).rejects.toMatchObject({ status: 404 });
    for (const payment of [
      { ...pending, amountCents: 1 },
      { ...pending, gatewayTradeNo: 'pi_other' },
    ]) {
      await expect(
        setup(payment).repository.apply(notification),
      ).rejects.toMatchObject({ status: 409 });
    }
    await expect(
      setup().repository.apply({ ...notification, currency: 'usd' }),
    ).rejects.toMatchObject({ status: 409 });
  });
});
