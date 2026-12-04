import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module.js';
import { MoviesController } from './movies.controller.js';
import { MoviesRepository } from './movies.repository.js';
import { MoviesService } from './movies.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [MoviesController],
  providers: [MoviesRepository, MoviesService],
  exports: [MoviesRepository, MoviesService],
})
export class MoviesModule {}
