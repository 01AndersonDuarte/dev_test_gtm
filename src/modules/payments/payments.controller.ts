import {
  Controller,
  ClassSerializerInterceptor,
  SerializeOptions,
  UseInterceptors,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { User } from '../../decorators/user.decorator.js';
import { AuthGuard } from '../../guards/auth.guard.js';
import type { AuthenticatedUser } from '../../guards/types/authenticated-user.js';
import { ApiGetPayment } from './decorators/payments.decorator.js';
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

  @Get(':id')
  @ApiGetPayment()
  get(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @User() user: AuthenticatedUser,
  ) {
    return this.payments.get(id, user.id);
  }
}
