import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service.js';
import type { CredentialsDto } from './dto/credentials.dto.js';

const BCRYPT_COST = 12;
const TOKEN_SECONDS = 3600;

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async register(credentials: CredentialsDto) {
    const email = credentials.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(credentials.password, BCRYPT_COST);
    const user = await this.usersService.createUser({ email, passwordHash });

    return { id: user.id, email: user.email };
  }

  async login(credentials: CredentialsDto) {
    const user = await this.usersService.findUserByEmail(
      credentials.email.trim().toLowerCase(),
    );

    if (
      !user ||
      !(await bcrypt.compare(credentials.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    return {
      accessToken: await this.jwtService.signAsync(
        {},
        { subject: user.id, expiresIn: TOKEN_SECONDS, algorithm: 'HS256' },
      ),
      tokenType: 'Bearer',
      expiresIn: TOKEN_SECONDS,
    };
  }

  checkToken(token: string) {
    return this.jwtService.verifyAsync<{ sub: string; exp: number }>(token, {
      algorithms: ['HS256'],
    });
  }
}
