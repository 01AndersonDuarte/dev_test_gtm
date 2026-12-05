import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { describe, expect, it } from 'vitest';

import { StripeWebhookVerifier } from '../../src/modules/payments/stripe/stripe-webhook.verifier.js';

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
  return new StripeWebhookVerifier(
    new ConfigService({ STRIPE_WEBHOOK_SECRET: secret }),
  );
}

describe('Stripe webhook validation', () => {
  it('verifies an authentic event and passes the payment to persistence', async () => {
    const service = setup();
    const { body, signature } = signed(fixture());

    expect(service.parse(body, { 'stripe-signature': signature })).toEqual({
      paymentId,
      gatewayId: 'pi_test',
      amount: 1200,
      currency: 'brl',
      paid: true,
    });
  });

  it('rejects missing or altered signatures', async () => {
    const service = setup();
    const { body, signature } = signed(fixture());

    expect(() =>
      service.parse(undefined, { 'stripe-signature': signature }),
    ).toThrow();
    expect(() =>
      service.parse(Buffer.from(body.toString() + ' '), {
        'stripe-signature': signature,
      }),
    ).toThrow();
  });

  it('rejects live events and partial payments', async () => {
    const service = setup();
    const event = fixture();
    event.livemode = true;
    let message = signed(event);
    expect(() =>
      service.parse(message.body, { 'stripe-signature': message.signature }),
    ).toThrow();

    event.livemode = false;
    event.data.object.amount_received = 1;
    message = signed(event);
    expect(() =>
      service.parse(message.body, { 'stripe-signature': message.signature }),
    ).toThrow();
  });

  it('ignores unrelated events', () => {
    const service = setup();
    const unrelated = signed({ type: 'customer.created', livemode: false });
    expect(
      service.parse(unrelated.body, {
        'stripe-signature': unrelated.signature,
      }),
    ).toBeNull();
  });

  it.each([
    { id: '' },
    { amount: 0, amount_received: 0 },
    { currency: '' },
  ])('rejects malformed payment details: %j', (details) => {
    const event = fixture();
    Object.assign(event.data.object, details);
    const message = signed(event);

    expect(() =>
      setup().parse(message.body, { 'stripe-signature': message.signature }),
    ).toThrow('Dados do evento inválidos');
  });
});
