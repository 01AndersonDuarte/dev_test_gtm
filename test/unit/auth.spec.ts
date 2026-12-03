import 'reflect-metadata';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../src/modules/auth/auth.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { UsersRepository } from '../../src/modules/users/users.repository.js';
import { AuthGuard } from '../../src/guards/auth.guard.js';
import type { ExecutionContext } from '@nestjs/common';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

const secret = 'unit-test-secret';
const credentials = { email: 'user@example.com', password: 'StrongP@ssw0rd!' };

describe('auth reference flow', () => {
  it('hashes the password before passing signup data to users', async () => {
    const createUser = vi.fn().mockResolvedValue(undefined);
    const service = new AuthService(new JwtService({ secret }), {
      createUser,
    } as unknown as UsersService);

    await service.signup({ ...credentials, name: 'User', cpf: '12345678901' });

    const input = createUser.mock.calls[0][0];
    expect(input.password).not.toBe(credentials.password);
    expect(await bcrypt.compare(credentials.password, input.password)).toBe(
      true,
    );
    expect(input.password.startsWith('$2b$10$')).toBe(true);
  });

  it('signs in using the reference issuer, audience and three-day expiry', async () => {
    const password = await bcrypt.hash(credentials.password, 4);
    const users = {
      findUserByEmail: vi
        .fn()
        .mockResolvedValue({
          id: 'user-id',
          email: credentials.email,
          password,
        }),
    };
    const service = new AuthService(
      new JwtService({ secret }),
      users as unknown as UsersService,
    );

    const result = await service.signin(credentials);
    const payload = service.checkToken(result.accessToken);

    expect(payload).toMatchObject({
      sub: 'user-id',
      email: credentials.email,
      iss: 'dev_test_cobuccio',
      aud: 'users',
    });
    expect(payload.exp! - payload.iat!).toBe(3 * 24 * 60 * 60);
  });

  it('rejects unknown users, incorrect passwords and expired tokens', async () => {
    const password = await bcrypt.hash('different', 4);
    const users = {
      findUserByEmail: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ password }),
    };
    const jwt = new JwtService({ secret });
    const service = new AuthService(jwt, users as unknown as UsersService);

    await expect(service.signin(credentials)).rejects.toThrow(
      'Something is wrong.',
    );
    await expect(service.signin(credentials)).rejects.toThrow(
      'Something is wrong.',
    );
    expect(() =>
      service.checkToken(
        jwt.sign(
          {},
          { expiresIn: -1, issuer: 'dev_test_cobuccio', audience: 'users' },
        ),
      ),
    ).toThrow();
  });

  it('guard sets the authenticated user and rejects invalid tokens or missing accounts', async () => {
    const checkToken = vi.fn().mockReturnValue({ email: credentials.email });
    const users = {
      findUserByEmail: vi
        .fn()
        .mockResolvedValue({ id: 'user-id', email: credentials.email }),
    };
    const guard = new AuthGuard(
      { checkToken } as unknown as AuthService,
      users as unknown as UsersService,
    );
    const request = { headers: { authorization: '' } };
    const response = { locals: {} };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow();
    request.headers.authorization = 'Bearer token';
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(response.locals).toEqual({
      user: { id: 'user-id', email: credentials.email },
    });
    users.findUserByEmail.mockResolvedValueOnce(null);
    await expect(guard.canActivate(context)).rejects.toThrow();
    checkToken.mockImplementationOnce(() => {
      throw new Error('invalid');
    });
    await expect(guard.canActivate(context)).rejects.toThrow();
  });
});

describe('user reference flow', () => {
  it('creates only when both email and CPF are available', async () => {
    const repository = {
      findUserByEmail: vi.fn().mockResolvedValue(null),
      findUserByCpf: vi.fn().mockResolvedValue(null),
      createUser: vi.fn(),
    };
    const service = new UsersService(repository as unknown as UsersRepository);
    const input = { ...credentials, name: 'User', cpf: '12345678901' };

    await service.createUser(input);
    expect(repository.createUser).toHaveBeenCalledOnce();
    repository.findUserByEmail.mockResolvedValueOnce({ id: 'existing' });
    await service.createUser(input);
    repository.findUserByCpf.mockResolvedValueOnce({ id: 'existing' });
    await service.createUser(input);
    expect(repository.createUser).toHaveBeenCalledOnce();
  });

  it('passes user operations and wallet creation to Prisma', async () => {
    const prisma = { user: { create: vi.fn(), findUnique: vi.fn() } };
    const repository = new UsersRepository(prisma as unknown as PrismaService);
    const service = new UsersService(repository);
    const input = { ...credentials, name: 'User', cpf: '12345678901' };

    await repository.createUser(input);
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { ...input, wallets: { create: { balance: 0 } } },
    });
    await service.findUserByEmail(input.email);
    expect(prisma.user.findUnique).toHaveBeenLastCalledWith({
      where: { email: input.email },
    });
    await service.findUserByCpf(input.cpf);
    expect(prisma.user.findUnique).toHaveBeenLastCalledWith({
      where: { cpf: input.cpf },
    });
    await service.findUserById('id');
    expect(prisma.user.findUnique).toHaveBeenLastCalledWith({
      where: { id: 'id' },
    });
  });
});
