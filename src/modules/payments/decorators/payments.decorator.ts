import { applyDecorators } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { PaymentResponseDto } from '../dto/payment-response.dto.js';

export function ApiListPayments() {
  return applyDecorators(
    ApiOperation({
      summary: 'Lista pagamentos do titular com filtros combináveis',
    }),
    ApiResponse({
      status: 200,
      description:
        'Pagamentos em ordem decrescente de criação e ID; lista vazia quando não há resultados',
      type: PaymentResponseDto,
      isArray: true,
    }),
    ApiResponse({ status: 400, description: 'Filtro inválido' }),
    ApiResponse({ status: 401, description: 'Não autenticado' }),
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

export function ApiStripeWebhook() {
  return applyDecorators(
    ApiOperation({ summary: 'Recebe eventos assinados do sandbox Stripe' }),
    ApiHeader({ name: 'Stripe-Signature', required: true }),
    ApiResponse({ status: 200, description: 'Evento recebido' }),
    ApiResponse({ status: 400, description: 'Evento inválido' }),
    ApiResponse({ status: 401, description: 'Assinatura inválida' }),
    ApiResponse({ status: 404, description: 'Pagamento não encontrado' }),
    ApiResponse({ status: 409, description: 'Dados divergentes' }),
    ApiResponse({ status: 503, description: 'Falha temporária' }),
  );
}
