import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { CredentialsDto } from './dto/credentials.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  @Post('register')
  @ApiOperation({ summary: 'Cadastrar conta' })
  @ApiCreatedResponse({
    schema: {
      example: {
        id: 'b7f5502a-1535-45de-a131-37ea558c32db',
        email: 'cliente@example.com',
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Dados inválidos' })
  @ApiConflictResponse({ description: 'E-mail em uso' })
  register(@Body() credentials: CredentialsDto) {
    return this.authService.register(credentials);
  }
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Autenticar conta' })
  @ApiOkResponse({
    schema: {
      example: { accessToken: '<JWT>', tokenType: 'Bearer', expiresIn: 3600 },
    },
  })
  @ApiBadRequestResponse({ description: 'Dados inválidos' })
  @ApiUnauthorizedResponse({ description: 'Credenciais inválidas' })
  login(@Body() credentials: CredentialsDto) {
    return this.authService.login(credentials);
  }
}
