import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ApiAuthLogin, ApiAuthRegister } from './decorators/auth.decorator.js';
import { AuthService } from './auth.service.js';
import { CredentialsDto } from './dto/credentials.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiAuthRegister()
  register(@Body() credentials: CredentialsDto) {
    return this.authService.register(credentials);
  }

  @Post('login')
  @HttpCode(200)
  @ApiAuthLogin()
  login(@Body() credentials: CredentialsDto) {
    return this.authService.login(credentials);
  }
}
