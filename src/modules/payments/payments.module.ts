import { Module } from '@nestjs/common';

import { StripePixClient } from './stripe/stripe-pix.client.js';
import { StripeWebhookVerifier } from './stripe/stripe-webhook.verifier.js';
import { StripeWebhookController } from './stripe/stripe-webhook.controller.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsRepository } from './payments.repository.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule],
  controllers: [PaymentsController, StripeWebhookController],
  providers: [
    PaymentsRepository,
    PaymentsService,
    StripePixClient,
    StripeWebhookVerifier,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
