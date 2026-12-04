import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { MoviesModule } from '../movies/movies.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsRepository } from './payments.repository.js';
import { PaymentsService } from './payments.service.js';
import { StripePixClient } from './stripe-pix.client.js';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, MoviesModule],
  controllers: [PaymentsController],
  providers: [PaymentsRepository, PaymentsService, StripePixClient],
})
export class PaymentsModule {}
