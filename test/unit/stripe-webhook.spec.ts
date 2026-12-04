import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';

import { StripeWebhookService } from '../../src/modules/payments/stripe-webhook.service.js';
import type { StripeWebhookRepository } from '../../src/modules/payments/stripe-webhook.repository.js';

const secret = 'whsec_unit';
const paymentId = '10000000-0000-4000-8000-000000000001';

function fixture() {
  return {
    type: 'payment_intent.succeeded',
    livemode: false,
    data: {
      object: {
        id: 'pi_test',
        object: 'payment_intent',
        livemode: false,
        metadata: { paymentId },
        amount: 1200,
        amount_received: 1200,
        currency: 'brl',
        payment_method_types: ['pix'],
      },
    },
  };
}

function signed(event: object) {
  const payload = JSON.stringify(event);
  return {
    body: Buffer.from(payload),
    signature: Stripe.webhooks.generateTestHeaderString({ payload, secret }),
  };
}

function setup() {
  const repository = { apply: vi.fn().mockResolvedValue(undefined) };
  const service = new StripeWebhookService(
    new ConfigService({ STRIPE_WEBHOOK_SECRET: secret }),
    repository as unknown as StripeWebhookRepository,
  );
  return { service, repository };
}

describe('Stripe webhook validation', () => {
  it('verifies an authentic event and passes the payment to persistence', async () => {
    const { service, repository } = setup();
    const { body, signature } = signed(fixture());

    await service.handle(body, signature);

    expect(repository.apply).toHaveBeenCalledWith({
      paymentId,
      gatewayId: 'pi_test',
      amount: 1200,
      currency: 'brl',
      paid: true,
    });
  });

  it('rejects missing or altered signatures', async () => {
    const { service } = setup();
    const { body, signature } = signed(fixture());

    await expect(service.handle(undefined, signature)).rejects.toMatchObject({
      status: 401,
    });
    await expect(
      service.handle(Buffer.from(body.toString() + ' '), signature),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('rejects live events and partial payments', async () => {
    const { service } = setup();
    const event = fixture();
    event.livemode = true;
    let message = signed(event);
    await expect(
      service.handle(message.body, message.signature),
    ).rejects.toMatchObject({ status: 400 });

    event.livemode = false;
    event.data.object.amount_received = 1;
    message = signed(event);
    await expect(
      service.handle(message.body, message.signature),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('ignores unrelated events and translates persistence failures', async () => {
    const { service, repository } = setup();
    const unrelated = signed({ type: 'customer.created', livemode: false });
    await service.handle(unrelated.body, unrelated.signature);
    expect(repository.apply).not.toHaveBeenCalled();

    repository.apply.mockRejectedValueOnce(new Error('database'));
    const message = signed(fixture());
    await expect(
      service.handle(message.body, message.signature),
    ).rejects.toMatchObject({ status: 503 });
  });
});
