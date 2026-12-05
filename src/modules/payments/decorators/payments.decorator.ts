import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

import { PaymentResponseDto } from '../dto/payment-response.dto.js';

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
