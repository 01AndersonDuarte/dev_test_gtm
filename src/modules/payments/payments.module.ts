import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { MoviesModule } from '../movies/movies.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsRepository } from './payments.repository.js';
import { PaymentsService } from './payments.service.js';
import { StripePixClient } from './stripe-pix.client.js';
import { StripeWebhookController } from './stripe-webhook.controller.js';
import { StripeWebhookVerifier } from './stripe-webhook.verifier.js';
import { PAYMENT_GATEWAY } from './contracts/payment-gateway.js';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, MoviesModule],
  controllers: [PaymentsController, StripeWebhookController],
  providers: [
    PaymentsRepository,
    PaymentsService,
    StripePixClient,
    StripeWebhookVerifier,
    { provide: PAYMENT_GATEWAY, useExisting: StripePixClient },
  ],
})
export class PaymentsModule {}
