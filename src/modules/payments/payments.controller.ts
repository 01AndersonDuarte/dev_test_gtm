import {
  Body,
  Controller,
  ClassSerializerInterceptor,
  HttpStatus,
  SerializeOptions,
  UseInterceptors,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { User } from '../../decorators/user.decorator.js';
import { AuthGuard } from '../../guards/auth.guard.js';
import type { AuthenticatedUser } from '../../guards/types/authenticated-user.js';
import {
  ApiCreatePayment,
  ApiGetPayment,
} from './decorators/payments.decorator.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { PaymentResponseDto } from './dto/payment-response.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
@SerializeOptions({ type: PaymentResponseDto, excludeExtraneousValues: true })
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @ApiCreatePayment()
  async create(
    @Body() input: CreatePaymentDto,
    @User() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.payments.create(input, user.id);
    response.status(result.created ? HttpStatus.CREATED : HttpStatus.OK);

    return result.payment;
  }

  @Get(':id')
  @ApiGetPayment()
  get(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @User() user: AuthenticatedUser,
  ) {
    return this.payments.get(id, user.id);
  }
}
