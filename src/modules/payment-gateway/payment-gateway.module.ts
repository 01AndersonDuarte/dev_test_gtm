import { Module } from '@nestjs/common';

import { PAYMENT_GATEWAY } from './contracts/payment-gateway.js';
import { StripePixClient } from './stripe/stripe-pix.client.js';
import { StripeWebhookVerifier } from './stripe/stripe-webhook.verifier.js';

@Module({
  providers: [
    StripePixClient,
    StripeWebhookVerifier,
    { provide: PAYMENT_GATEWAY, useExisting: StripePixClient },
  ],
  exports: [PAYMENT_GATEWAY],
})
export class PaymentGatewayModule {}
