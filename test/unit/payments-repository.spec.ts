import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../src/generated/prisma/client.js';
import { PaymentsRepository } from '../../src/modules/payments/payments.repository.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import type { MoviesRepository } from '../../src/modules/movies/movies.repository.js';

const input = { paymentId: 'id', movieId: 'movie' };
const payment = {
  id: 'id',
  movieId: 'movie',
  userId: 'user',
  amountCents: 1200,
};

function setup(
  existing: unknown = null,
  movies = [{ id: 'movie', priceCents: 1200, availableCopies: 1 }],
) {
  const tx = {
    $queryRaw: vi.fn(),
    payment: {
      findUnique: vi.fn().mockResolvedValue(existing),
      create: vi.fn().mockResolvedValue(payment),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (fn) => fn(tx)),
    payment: {
      findFirst: vi.fn().mockResolvedValue(payment),
      updateMany: vi.fn(),
    },
  };
  const movieRepository = { listMovies: vi.fn().mockResolvedValue(movies) };
  return {
    repo: new PaymentsRepository(
      prisma as unknown as PrismaService,
      movieRepository as unknown as MoviesRepository,
    ),
    prisma,
    tx,
  };
}

describe('payment reservations', () => {
  it('reserves catalog price and retrieves a payment by owner', async () => {
    const { repo, tx, prisma } = setup();
    expect(await repo.reserve(input, 'user')).toEqual({
      payment,
      created: true,
    });
    expect(tx.payment.create).toHaveBeenCalledWith({
      data: {
        id: 'id',
        movieId: 'movie',
        userId: 'user',
        amountCents: 1200,
        status: 'PENDING',
      },
    });
    await repo.find('id', 'user');
    expect(prisma.payment.findFirst).toHaveBeenCalledWith({
      where: { id: 'id', userId: 'user' },
    });
    await repo.saveGateway('id', 'pi', 'pix');
    await repo.fail('id');
    expect(prisma.payment.updateMany).toHaveBeenCalledTimes(2);
  });

  it('reuses only the same owner and movie', async () => {
    expect(await setup(payment).repo.reserve(input, 'user')).toEqual({
      payment,
      created: false,
    });
    await expect(
      setup(payment).repo.reserve(input, 'other'),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      setup({ ...payment, movieId: 'other' }).repo.reserve(input, 'user'),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('rejects missing or unavailable movies', async () => {
    await expect(
      setup(null, []).repo.reserve(input, 'user'),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      setup(null, [
        { id: 'movie', priceCents: 1200, availableCopies: 0 },
      ]).repo.reserve(input, 'user'),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('resolves unique-key races without revealing other owners', async () => {
    const { repo, prisma } = setup();
    const error = new Prisma.PrismaClientKnownRequestError('duplicate', {
      code: 'P2002',
      clientVersion: '7',
    });
    prisma.$transaction.mockRejectedValue(error);
    expect(await repo.reserve(input, 'user')).toEqual({
      payment,
      created: false,
    });
    prisma.payment.findFirst.mockResolvedValue(null);
    await expect(repo.reserve(input, 'user')).rejects.toMatchObject({
      status: 409,
    });
    prisma.$transaction.mockRejectedValue(new Error('database'));
    await expect(repo.reserve(input, 'user')).rejects.toThrow('database');
  });
});
