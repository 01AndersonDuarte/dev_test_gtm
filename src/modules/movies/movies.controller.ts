import {
  Body,
  BadRequestException,
  Controller,
  Get,
  Post,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Res,
  HttpStatus,
  UseInterceptors,
  ClassSerializerInterceptor,
  SerializeOptions,
} from '@nestjs/common';
import type { Response } from 'express';
import { User } from '../../decorators/user.decorator.js';
import { AuthGuard } from '../../guards/auth.guard.js';
import type { AuthenticatedUser } from '../../guards/types/authenticated-user.js';
import { ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { ApiCreatePayment } from '../payments/decorators/payments.decorator.js';
import { PaymentResponseDto } from '../payments/dto/payment-response.dto.js';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MovieResponseDto } from './dto/movie-response.dto.js';
import { MoviesService } from './movies.service.js';

@ApiTags('movies')
@Controller('movies')
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista filmes do catálogo' })
  @ApiOkResponse({ type: MovieResponseDto, isArray: true })
  listMovies() {
    return this.movies.listMovies();
  }
  @Post(':id/rent')
  @UseGuards(AuthGuard)
  @UseInterceptors(ClassSerializerInterceptor)
  @SerializeOptions({ type: PaymentResponseDto, excludeExtraneousValues: true })
  @ApiBearerAuth()
  @ApiBody({ required: false, schema: { type: 'object', maxProperties: 0 } })
  @ApiCreatePayment()
  async rent(
    @Body() body: unknown,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @User() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    if (
      body != null &&
      (typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).length)
    ) {
      throw new BadRequestException('O corpo deve estar vazio');
    }
    const result = await this.movies.rent(id, user.id);
    response.status(result.created ? HttpStatus.CREATED : HttpStatus.OK);
    return result.payment;
  }
}
