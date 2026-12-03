import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { CredentialsDto } from '../../src/modules/auth/dto/credentials.dto.js';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import { AuthGuard } from '../../src/guards/auth.guard.js';
import type { ExecutionContext } from '@nestjs/common';
import { UsersService } from '../../src/modules/users/users.service.js';
import { UsersRepository } from '../../src/modules/users/users.repository.js';
import { Prisma } from '../../src/generated/prisma/client.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

const secret = 'unit-test-secret';
describe('credentials and token validation', () => {
  it('normalizes email and validates the UTF-8 bcrypt limit', async () => {
    const valid = plainToInstance(CredentialsDto, {
      email: ' User@Example.COM ',
      password: 'é'.repeat(36),
    });
    expect(valid.email).toBe('user@example.com');
    const nonString = plainToInstance(CredentialsDto, {
      email: 5,
      password: 5,
    });
    expect(await validate(nonString)).toHaveLength(2);
    expect(await validate(valid)).toHaveLength(0);
    const invalid = plainToInstance(CredentialsDto, {
      email: 'invalid',
      password: 'é'.repeat(37),
    });
    expect((await validate(invalid)).map((error) => error.property)).toEqual(
      expect.arrayContaining(['email', 'password']),
    );
    const short = plainToInstance(CredentialsDto, {
      email: 'user@example.com',
      password: 'short',
    });
    expect((await validate(short)).map((error) => error.property)).toContain(
      'password',
    );
  });
  it('rejects expired tokens, invalid signatures and algorithms', async () => {
    const jwt = new JwtService({ secret });
    const service = new AuthService(jwt, {} as UsersService);
    const expired = jwt.sign({}, { subject: 'user', expiresIn: -1 });
    const wrongSignature = new JwtService({ secret: 'different' }).sign(
      {},
      { subject: 'user', expiresIn: 3600 },
    );
    const wrongAlgorithm = jwt.sign(
      {},
      { subject: 'user', expiresIn: 3600, algorithm: 'HS384' },
    );
    await expect(service.checkToken(expired)).rejects.toThrow();
    await expect(service.checkToken(wrongSignature)).rejects.toThrow();
    await expect(service.checkToken(wrongAlgorithm)).rejects.toThrow();
  });
  it('requires a Bearer token and binds the verified subject', async () => {
    const jwt = new JwtService({ secret });
    const service = new AuthService(jwt, {} as UsersService);
    const guard = new AuthGuard(service);
    const request: {
      headers: { authorization?: string };
      user?: { id: string };
    } = { headers: {} };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    await expect(guard.canActivate(context)).rejects.toThrow();
    request.headers.authorization = `Bearer ${jwt.sign({}, { subject: 'user', expiresIn: 3600 })}`;
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user' });
    request.headers.authorization = 'Basic invalid';
    await expect(guard.canActivate(context)).rejects.toThrow();
    request.headers.authorization = `Bearer ${jwt.sign({}, { subject: 'user' })}`;
    await expect(guard.canActivate(context)).rejects.toThrow();
    request.headers.authorization = 'Bearer invalid';
    await expect(guard.canActivate(context)).rejects.toThrow();
  });
  it('returns the same unauthorized response for unknown users and incorrect passwords', async () => {
    const users = {
      findUserByEmail: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          passwordHash: await (
            await import('bcrypt')
          ).hash('correct-password', 4),
        }),
    };
    const service = new AuthService(
      new JwtService({ secret }),
      users as unknown as UsersService,
    );
    await expect(
      service.login({ email: 'test@example.com', password: 'incorrect' }),
    ).rejects.toThrow('Credenciais inválidas');
    await expect(
      service.login({ email: 'test@example.com', password: 'incorrect' }),
    ).rejects.toThrow('Credenciais inválidas');
  });
});

describe('user registration', () => {
  it('hashes the password, normalizes the email and returns public fields', async () => {
    const createUser = vi.fn(
      async (input: { email: string; passwordHash: string }) => ({
        id: 'id',
        ...input,
      }),
    );
    const service = new AuthService(new JwtService({ secret }), {
      createUser,
    } as unknown as UsersService);
    await expect(
      service.register({
        email: ' USER@example.com ',
        password: 'password123',
      }),
    ).resolves.toEqual({ id: 'id', email: 'user@example.com' });
    const input = createUser.mock.calls[0][0];
    expect(input.passwordHash).not.toBe('password123');
    expect(
      await (await import('bcrypt')).compare('password123', input.passwordHash),
    ).toBe(true);
  });
  it('issues a one-hour signed token after password verification', async () => {
    const hash = await (await import('bcrypt')).hash('password123', 4);
    const users = {
      findUserByEmail: vi
        .fn()
        .mockResolvedValue({ id: 'id', passwordHash: hash }),
    };
    const jwt = new JwtService({ secret });
    const service = new AuthService(jwt, users as unknown as UsersService);
    const result = await service.login({
      email: ' USER@example.com ',
      password: 'password123',
    });
    expect(users.findUserByEmail).toHaveBeenCalledWith('user@example.com');
    expect(jwt.verify(result.accessToken)).toMatchObject({ sub: 'id' });
    expect(result.expiresIn).toBe(3600);
  });
  it('converts a database uniqueness conflict into a conflict response and propagates other errors', async () => {
    const createUser = vi.fn();
    const service = new UsersService({
      createUser,
    } as unknown as UsersRepository);
    const input = { email: 'a@example.com', passwordHash: 'hash' };
    createUser.mockResolvedValueOnce({ id: 'id', ...input });
    await expect(service.createUser(input)).resolves.toMatchObject({
      id: 'id',
    });
    createUser.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expect(service.createUser(input)).rejects.toThrow('E-mail em uso');
    createUser.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(service.createUser(input)).rejects.toThrow(
      'database unavailable',
    );
  });
  it('passes persistence operations to Prisma', async () => {
    const prisma = {
      user: {
        create: vi.fn().mockResolvedValue({ id: 'id' }),
        findUnique: vi.fn().mockResolvedValue(null),
      },
    };
    const repository = new UsersRepository(prisma as unknown as PrismaService);
    const service = new UsersService(repository);
    const input = { email: 'a@example.com', passwordHash: 'hash' };
    await expect(repository.createUser(input)).resolves.toEqual({ id: 'id' });
    expect(prisma.user.create).toHaveBeenCalledWith({ data: input });
    await expect(service.findUserByEmail(input.email)).resolves.toBeNull();
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: input.email },
    });
  });
});
