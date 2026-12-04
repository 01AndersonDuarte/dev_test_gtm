import {
  BadRequestException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

import { StripeWebhookRepository } from './stripe-webhook.repository.js';
import { readPixNotification } from './stripe-webhook.validation.js';

@Injectable()
export class StripeWebhookService {
  private readonly secret: string;

  constructor(
    config: ConfigService,
    private readonly repository: StripeWebhookRepository,
  ) {
    this.secret = config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    if (!this.secret.startsWith('whsec_')) {
      throw new Error('STRIPE_WEBHOOK_SECRET inválido');
    }
  }

  async handle(body: Buffer | undefined, signature: string | undefined) {
    const event = this.verifySignature(body, signature);
    const notification = readPixNotification(event);

    if (!notification) {
      return;
    }

    try {
      await this.repository.apply(notification);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new ServiceUnavailableException('Falha ao processar evento');
    }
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
