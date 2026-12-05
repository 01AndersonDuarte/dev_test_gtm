import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { isUUID } from 'class-validator';

import type {
  PaymentNotification,
  WebhookHeaders,
} from '../payment-notification.js';

@Injectable()
export class StripeWebhookVerifier {
  private readonly secret: string;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    if (!this.secret.startsWith('whsec_')) {
      throw new Error('STRIPE_WEBHOOK_SECRET inválido');
    }
  }

  parse(body: Buffer | undefined, headers: WebhookHeaders) {
    const signature = headers['stripe-signature'];
    const event = this.verifySignature(
      body,
      typeof signature === 'string' ? signature : undefined,
    );

    return readPixNotification(event);
  }

  private verifySignature(
    body: Buffer | undefined,
    signature: string | undefined,
  ) {
    if (!body || !signature) {
      throw new UnauthorizedException('Assinatura ausente');
    }

    try {
      return Stripe.webhooks.constructEvent(body, signature, this.secret);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new BadRequestException('Evento inválido');
      }
      throw new UnauthorizedException('Assinatura inválida');
    }
  }
}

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
    intent.id.length === 0 ||
    !Number.isInteger(intent.amount) ||
    intent.amount <= 0 ||
    typeof intent.currency !== 'string' ||
    intent.currency.length === 0 ||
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

function readPixNotification(event: Stripe.Event): PaymentNotification | null {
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
