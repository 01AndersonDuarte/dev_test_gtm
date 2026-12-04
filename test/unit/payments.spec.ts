import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { PaymentsService } from '../../src/modules/payments/payments.service.js';
import type { PaymentsRepository } from '../../src/modules/payments/payments.repository.js';
import type { StripePixClient } from '../../src/modules/payments/stripe-pix.client.js';

const input = { paymentId: 'payment', movieId: 'movie' };
const payment = {
  id: 'payment',
  movieId: 'movie',
  userId: 'user',
  amountCents: 1200,
  status: 'PENDING',
  pixCode: null,
  startsAt: null,
  endsAt: null,
};

describe('payment creation failures', () => {
  it('marks a definitive Stripe rejection as failed', async () => {
    const repository = {
      reserve: vi.fn().mockResolvedValue({ payment, created: true }),
      fail: vi.fn(),
    };
    const stripe = {
      create: vi
        .fn()
        .mockRejectedValue(
          new Stripe.errors.StripeInvalidRequestError({
            message: 'invalid',
            type: 'invalid_request_error',
          }),
        ),
    };
    const service = new PaymentsService(
      repository as unknown as PaymentsRepository,
      stripe as unknown as StripePixClient,
    );
    await expect(service.create(input, 'user')).rejects.toMatchObject({
      status: 502,
    });
    expect(repository.fail).toHaveBeenCalledWith('payment');
  });

  it('keeps an uncertain gateway result pending', async () => {
    const repository = {
      reserve: vi.fn().mockResolvedValue({ payment, created: true }),
      fail: vi.fn(),
    };
    const stripe = { create: vi.fn().mockRejectedValue(new Error('timeout')) };
    const service = new PaymentsService(
      repository as unknown as PaymentsRepository,
      stripe as unknown as StripePixClient,
    );
    await expect(service.create(input, 'user')).rejects.toMatchObject({
      status: 503,
    });
    expect(repository.fail).not.toHaveBeenCalled();
  });
});
