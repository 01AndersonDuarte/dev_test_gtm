import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { HealthModule } from './modules/health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StripeWebhookModule } from './modules/payment-gateway/stripe/stripe-webhook.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { MoviesModule } from './modules/movies/movies.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HealthModule,
    PrismaModule,
    AuthModule,
    MoviesModule,
    PaymentsModule,
    StripeWebhookModule,
  ],
})
export class AppModule {}
