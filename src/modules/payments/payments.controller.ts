import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { User } from '../../decorators/user.decorator.js';
import { AuthGuard } from '../../guards/auth.guard.js';
import type { AuthenticatedUser } from '../../guards/types/authenticated-user.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { PaymentResponseDto } from './dto/payment-response.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Reserva um filme e cria cobrança Pix de teste' })
  @ApiResponse({
    status: 201,
    description: 'Cobrança criada',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: 200,
    description: 'Repetição da operação',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 401, description: 'Não autenticado' })
  @ApiResponse({ status: 404, description: 'Filme não encontrado' })
  @ApiResponse({
    status: 409,
    description: 'Filme indisponível ou referência já utilizada',
  })
  @ApiResponse({
    status: 502,
    description: 'Cobrança recusada, inclui paymentId',
  })
  @ApiResponse({
    status: 503,
    description: 'Resultado incerto, inclui paymentId',
  })
  async create(
    @Body() input: CreatePaymentDto,
    @User() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.payments.create(input, user.id);
    response.status(result.created ? 201 : 200);
    return result.payment;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consulta pagamento do titular' })
  @ApiResponse({
    status: 200,
    description: 'Pagamento encontrado',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 401, description: 'Não autenticado' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  get(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @User() user: AuthenticatedUser,
  ) {
    return this.payments.get(id, user.id);
  }
}
