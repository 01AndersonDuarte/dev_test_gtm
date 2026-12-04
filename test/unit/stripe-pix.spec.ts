import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PaymentRejectedError } from '../../src/modules/payment-gateway/contracts/payment-gateway.js';
import type { StripeWebhookVerifier } from '../../src/modules/payment-gateway/stripe/stripe-webhook.verifier.js';
import { StripePixClient } from '../../src/modules/payment-gateway/stripe/stripe-pix.client.js';

describe('Stripe Pix client', () => {
  it('requires a test key', () => {
    expect(
      () =>
        new StripePixClient(
          new ConfigService({ STRIPE_SECRET_KEY: 'sk_live_test' }),
        ),
    ).toThrow();
  });

  it('sends integer cents and validates sandbox payment details', async () => {
    const client = new StripePixClient(
      new ConfigService({ STRIPE_SECRET_KEY: 'sk_test_test' }),
      {} as StripeWebhookVerifier,
    );
    const create = vi.fn().mockResolvedValue({
      id: 'pi_test',
      amount: 1200,
      currency: 'brl',
      livemode: false,
      metadata: { paymentId: 'payment' },
      next_action: { pix_display_qr_code: { data: 'pix' } },
    });
    (client as unknown as { stripe: unknown }).stripe = {
      paymentIntents: { create },
    };
    expect(await client.create('payment', 1200)).toEqual({
      gatewayTradeNo: 'pi_test',
      pixCode: 'pix',
    });
    expect(create.mock.calls[0][0].amount).toBe(1200);
    expect(create.mock.calls[0][1].idempotencyKey).toBe('payment');
    for (const override of [
      { livemode: true },
      { amount: 1 },
      { currency: 'usd' },
      { metadata: {} },
      { next_action: null },
    ]) {
      create.mockResolvedValueOnce({
        id: 'pi_test',
        amount: 1200,
        currency: 'brl',
        livemode: false,
        metadata: { paymentId: 'payment' },
        next_action: { pix_display_qr_code: { data: 'pix' } },
        ...override,
      });
      await expect(client.create('payment', 1200)).rejects.toThrow(
        'Resposta Stripe inválida',
      );
    }
  });
});

it('translates a definitive Stripe rejection to the gateway contract', async () => {
  const client = new StripePixClient(
    new ConfigService({ STRIPE_SECRET_KEY: 'sk_test_test' }),
    {} as StripeWebhookVerifier,
  );
  const error = new Stripe.errors.StripeInvalidRequestError({
    type: 'invalid_request_error',
    message: 'invalid request',
  });
  (client as unknown as { stripe: unknown }).stripe = {
    paymentIntents: { create: vi.fn().mockRejectedValue(error) },
  };

  await expect(client.create('payment', 1200)).rejects.toBeInstanceOf(
    PaymentRejectedError,
  );
});
