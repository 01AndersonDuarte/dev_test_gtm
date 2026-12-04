import { applyDecorators } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse } from '@nestjs/swagger';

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
