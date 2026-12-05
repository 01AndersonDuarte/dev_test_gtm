import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';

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
    ApiParam({
      name: 'id',
      format: 'uuid',
      description: 'UUID v4 do pagamento',
      example: '00000000-0000-4000-8000-000000000003',
    }),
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
    ApiHeader({
      name: 'Stripe-Signature',
      required: true,
      description: 'Assinatura calculada pela Stripe sobre o corpo original',
    }),
    ApiBody({
      schema: {
        type: 'object',
        description:
          'Evento snapshot da Stripe; envie os bytes originais assinados.',
        example: {
          id: 'evt_test_example',
          type: 'payment_intent.succeeded',
          livemode: false,
          data: {
            object: {
              object: 'payment_intent',
              id: 'pi_test_example',
              livemode: false,
              amount: 1200,
              amount_received: 1200,
              currency: 'brl',
              payment_method_types: ['pix'],
              metadata: { paymentId: '00000000-0000-4000-8000-000000000003' },
            },
          },
        },
      },
    }),
    ApiResponse({
      status: 200,
      description: 'Evento recebido',
      content: {
        'text/html': { schema: { type: 'string', example: 'success' } },
      },
    }),
    ApiResponse({ status: 400, description: 'Evento inválido' }),
    ApiResponse({ status: 401, description: 'Assinatura inválida' }),
    ApiResponse({ status: 404, description: 'Pagamento não encontrado' }),
    ApiResponse({ status: 409, description: 'Dados divergentes' }),
    ApiResponse({ status: 503, description: 'Falha temporária' }),
  );
}
