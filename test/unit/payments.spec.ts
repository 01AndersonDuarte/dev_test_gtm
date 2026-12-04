import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { PaymentRejectedError } from '../../src/modules/payments/payment-notification.js';
import type { StripePixClient } from '../../src/modules/payments/stripe/stripe-pix.client.js';
import type { StripeWebhookVerifier } from '../../src/modules/payments/stripe/stripe-webhook.verifier.js';
import { PaymentsService } from '../../src/modules/payments/payments.service.js';
import type { PaymentsRepository } from '../../src/modules/payments/payments.repository.js';

const input = { paymentId: 'payment', movieId: 'movie' };
const payment = {
  id: 'payment',
  rental: { movieId: 'movie', userId: 'user', startsAt: null, endsAt: null },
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
      create: vi.fn().mockRejectedValue(new PaymentRejectedError('invalid')),
    };
    const service = new PaymentsService(
      repository as unknown as PaymentsRepository,
      stripe as unknown as StripePixClient,
      {} as StripeWebhookVerifier,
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
      {} as StripeWebhookVerifier,
    );
    await expect(service.create(input, 'user')).rejects.toMatchObject({
      status: 503,
    });
    expect(repository.fail).not.toHaveBeenCalled();
  });
});

describe('Stripe integration', () => {
  it('creates a charge and applies the verified notification', async () => {
    const notification = {
      paymentId: 'payment',
      gatewayId: 'external-id',
      amount: 1200,
      currency: 'brl',
      paid: true,
    };
    const repository = {
      reserve: vi.fn().mockResolvedValue({ payment, created: true }),
      saveGateway: vi.fn(),
      find: vi.fn().mockResolvedValue(payment),
      applyNotification: vi.fn(),
    };
    const gateway = {
      create: vi.fn().mockResolvedValue({
        gatewayTradeNo: 'external-id',
        pixCode: 'test-pix',
      }),
    };
    const service = new PaymentsService(
      repository as unknown as PaymentsRepository,
      gateway as unknown as StripePixClient,
      {
        parse: vi.fn().mockReturnValue(notification),
      } as unknown as StripeWebhookVerifier,
    );

    await service.create(input, 'user');
    await service.handleWebhook(Buffer.from('payload'), {
      'test-signature': 'signature',
    });

    expect(gateway.create).toHaveBeenCalledWith('payment', 1200);
    expect(repository.saveGateway).toHaveBeenCalledWith(
      'payment',
      'external-id',
      'test-pix',
    );
    expect(repository.applyNotification).toHaveBeenCalledWith(notification);
  });
});
