import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export function ApiAuthRegister() {
  return applyDecorators(
    ApiOperation({ summary: 'Cadastrar conta' }),
    ApiCreatedResponse({
      schema: {
        example: {
          id: 'b7f5502a-1535-45de-a131-37ea558c32db',
          email: 'cliente@example.com',
        },
      },
    }),
    ApiBadRequestResponse({ description: 'Dados inválidos' }),
    ApiConflictResponse({ description: 'E-mail em uso' }),
  );
}

export function ApiAuthLogin() {
  return applyDecorators(
    ApiOperation({ summary: 'Autenticar conta' }),
    ApiOkResponse({
      schema: {
        example: { accessToken: '<JWT>', tokenType: 'Bearer', expiresIn: 3600 },
      },
    }),
    ApiBadRequestResponse({ description: 'Dados inválidos' }),
    ApiUnauthorizedResponse({ description: 'Credenciais inválidas' }),
  );
}
