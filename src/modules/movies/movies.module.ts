import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module.js';
import { MoviesController } from './movies.controller.js';
import { MoviesRepository } from './movies.repository.js';

@Module({
  imports: [PrismaModule],
  controllers: [MoviesController],
  providers: [MoviesRepository],
  exports: [MoviesRepository],
})
export class MoviesModule {}
