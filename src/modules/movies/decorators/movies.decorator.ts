import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

import { PaymentResponseDto } from '../../payments/dto/payment-response.dto.js';
import { MovieResponseDto } from '../dto/movie-response.dto.js';

export function ApiListMovies() {
  return applyDecorators(
    ApiOperation({ summary: 'Lista filmes do catálogo' }),
    ApiOkResponse({ type: MovieResponseDto, isArray: true }),
  );
}

export function ApiRentMovie() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiBody({ required: false, schema: { type: 'object', maxProperties: 0 } }),
    ApiOperation({ summary: 'Aluga um filme e cria cobrança Pix de teste' }),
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
      description: 'Filme já alugado pelo titular',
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
