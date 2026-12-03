import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

import { AuthService } from '../modules/auth/auth.service.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: { id: string } }>();
    const match = /^Bearer ([^\s]+)$/i.exec(
      request.headers.authorization ?? '',
    );

    if (!match) {
      throw new UnauthorizedException();
    }

    try {
      const payload = await this.authService.checkToken(match[1]);

      if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') {
        throw new UnauthorizedException();
      }

      request.user = { id: payload.sub };

      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
