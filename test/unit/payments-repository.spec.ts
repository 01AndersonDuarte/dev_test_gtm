import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { PaymentsRepository } from '../../src/modules/payments/payments.repository.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

const input = { movieId: 'movie', userId: 'user', amountCents: 1200 };
const payment = {
  id: 'payment',
  rental: { movieId: 'movie', userId: 'user' },
  amountCents: 1200,
};

function setup(active: unknown = null, pending: unknown = null) {
  const tx = {
    $queryRaw: vi.fn(),
    rental: { findFirst: vi.fn().mockResolvedValue(active) },
    payment: {
      findFirst: vi.fn().mockResolvedValue(pending),
      create: vi.fn().mockResolvedValue(payment),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (fn) => fn(tx)),
    payment: {
      findFirst: vi.fn().mockResolvedValue(payment),
      findMany: vi.fn().mockResolvedValue([payment]),
      updateMany: vi.fn(),
    },
  };
  return {
    repo: new PaymentsRepository(prisma as unknown as PrismaService),
    tx,
    prisma,
  };
}

describe('payment reservations', () => {
  it('creates a payment using the catalog price and retrieves it by owner', async () => {
    const { repo, tx, prisma } = setup();
    expect(await repo.reserve(input)).toEqual({ payment, created: true });
    expect(tx.payment.create).toHaveBeenCalledWith({
      data: {
        id: expect.any(String),
        rental: { create: { movieId: 'movie', userId: 'user' } },
        amountCents: 1200,
        status: 'PENDING',
      },
      include: { rental: true },
    });
    await repo.find('payment', 'user');
    expect(prisma.payment.findFirst).toHaveBeenCalledWith({
      where: { id: 'payment', rental: { userId: 'user' } },
      include: { rental: true },
    });
    await repo.saveGateway('payment', 'pi', 'pix');
    await repo.fail('payment');
    expect(prisma.payment.updateMany).toHaveBeenCalledTimes(2);
  });

  it('reuses the pending payment and rejects an active rental', async () => {
    expect(await setup(null, payment).repo.reserve(input)).toEqual({
      payment,
      created: false,
    });
    await expect(
      setup({ id: 'active' }).repo.reserve(input),
    ).rejects.toMatchObject({ status: 409 });
  });
});

it('filters history by rental owner and orders ties by ID', async () => {
  const { repo, prisma } = setup();
  expect(await repo.list('user', { movieId: 'movie', status: 'PAID' })).toEqual(
    [payment],
  );
  expect(prisma.payment.findMany).toHaveBeenCalledWith({
    where: { rental: { userId: 'user', movieId: 'movie' }, status: 'PAID' },
    include: { rental: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
});
