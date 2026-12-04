import { BadRequestException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import type Stripe from 'stripe';

import type { PaymentNotification } from '../contracts/payment-gateway.js';

const SUCCESS_EVENT = 'payment_intent.succeeded';
const PAYMENT_EVENTS = [
  SUCCESS_EVENT,
  'payment_intent.payment_failed',
  'payment_intent.canceled',
];

function validateIntent(intent: Stripe.PaymentIntent, paid: boolean): void {
  if (
    !isUUID(intent.metadata.paymentId, '4') ||
    typeof intent.id !== 'string' ||
    !Number.isInteger(intent.amount) ||
    !Array.isArray(intent.payment_method_types) ||
    !intent.payment_method_types.includes('pix') ||
    (paid && intent.amount_received !== intent.amount)
  ) {
    throw new BadRequestException('Dados do evento inválidos');
  }
}

function getPaymentIntent(event: Stripe.Event): Stripe.PaymentIntent {
  const intent = event.data?.object as Stripe.PaymentIntent | undefined;
  if (
    !intent ||
    intent.object !== 'payment_intent' ||
    intent.livemode !== false
  ) {
    throw new BadRequestException('Evento inválido');
  }
  return intent;
}

export function readPixNotification(
  event: Stripe.Event,
): PaymentNotification | null {
  if (event.livemode !== false) {
    throw new BadRequestException('Evento fora do sandbox');
  }
  if (!PAYMENT_EVENTS.includes(event.type)) {
    return null;
  }

  const intent = getPaymentIntent(event);
  if (!intent.metadata?.paymentId) {
    return null;
  }

  const paid = event.type === SUCCESS_EVENT;
  validateIntent(intent, paid);

  return {
    paymentId: intent.metadata.paymentId,
    gatewayId: intent.id,
    amount: intent.amount,
    currency: intent.currency,
    paid,
  };
}
