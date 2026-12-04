import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

import { PaymentRejectedError } from '../payment-notification.js';

@Injectable()
export class StripePixClient {
  private readonly stripe: Stripe;

  constructor(config: ConfigService) {
    const key = config.getOrThrow<string>('STRIPE_SECRET_KEY');
    if (!key.startsWith('sk_test_')) {
      throw new Error('STRIPE_SECRET_KEY deve ser uma chave de teste');
    }

    this.stripe = new Stripe(key, { timeout: 10000, maxNetworkRetries: 0 });
  }

  async create(id: string, amount: number) {
    try {
      const intent = await this.stripe.paymentIntents.create(
        {
          amount,
          currency: 'brl',
          allowed_payment_method_types: ['pix'],
          confirm: true,
          payment_method_data: {
            type: 'pix',
            billing_details: {
              name: 'Cliente Teste',
              email: 'cliente@example.com',
              tax_id: '00000000000',
            },
          },
          metadata: { paymentId: id },
        },
        { idempotencyKey: id },
      );
      return this.validateIntent(intent, id, amount);
    } catch (error) {
      this.throwGatewayError(error);
    }
  }

  private throwGatewayError(error: unknown): never {
    if (
      error instanceof Stripe.errors.StripeInvalidRequestError ||
      error instanceof Stripe.errors.StripeCardError
    ) {
      throw new PaymentRejectedError('Cobrança recusada');
    }
    throw error;
  }

  private validateIntent(
    intent: Stripe.PaymentIntent,
    id: string,
    amount: number,
  ) {
    const code = intent.next_action?.pix_display_qr_code?.data;

    if (
      intent.livemode ||
      intent.amount !== amount ||
      intent.currency !== 'brl' ||
      intent.metadata.paymentId !== id ||
      !code
    ) {
      throw new Error('Resposta Stripe inválida');
    }

    return { gatewayTradeNo: intent.id, pixCode: code };
  }
}
