import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

import { PaymentResponseDto } from '../dto/payment-response.dto.js';

export function ApiCreatePayment() {
  return applyDecorators(
    ApiOperation({ summary: 'Reserva um filme e cria cobrança Pix de teste' }),
    ApiResponse({
      status: 201,
      description: 'Cobrança criada',
      type: PaymentResponseDto,
    }),
    ApiResponse({
      status: 200,
      description: 'Repetição da operação',
      type: PaymentResponseDto,
    }),
    ApiResponse({ status: 400, description: 'Dados inválidos' }),
    ApiResponse({ status: 401, description: 'Não autenticado' }),
    ApiResponse({ status: 404, description: 'Filme não encontrado' }),
    ApiResponse({
      status: 409,
      description: 'Filme indisponível ou referência já utilizada',
    }),
    ApiResponse({
      status: 502,
      description: 'Cobrança recusada, inclui paymentId',
    }),
    ApiResponse({
      status: 503,
      description: 'Resultado incerto, inclui paymentId',
    }),
  );
}

export function ApiGetPayment() {
  return applyDecorators(
    ApiOperation({ summary: 'Consulta pagamento do titular' }),
    ApiResponse({
      status: 200,
      description: 'Pagamento encontrado',
      type: PaymentResponseDto,
    }),
    ApiResponse({ status: 400, description: 'Identificador inválido' }),
    ApiResponse({ status: 401, description: 'Não autenticado' }),
    ApiResponse({ status: 404, description: 'Pagamento não encontrado' }),
  );
}
