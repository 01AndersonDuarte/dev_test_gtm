import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

import type { WebhookHeaders } from '../contracts/payment-gateway.js';
import { readPixNotification } from './stripe-webhook.validation.js';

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
