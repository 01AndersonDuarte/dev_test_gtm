import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';

import { loggerOptions } from './logger.config.js';

import { HealthModule } from './modules/health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { MoviesModule } from './modules/movies/movies.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggerModule.forRoot({ pinoHttp: loggerOptions() }),
    HealthModule,
    PrismaModule,
    AuthModule,
    MoviesModule,
    PaymentsModule,
  ],
})
export class AppModule {}
