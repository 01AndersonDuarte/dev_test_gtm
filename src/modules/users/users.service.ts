import { ConflictException, Injectable } from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client.js';
import { UsersRepository } from './users.repository.js';
import type { CreateUserInput } from './inputs/create-user.input.js';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async createUser(input: CreateUserInput) {
    try {
      return await this.usersRepository.createUser(input);
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('E-mail em uso');
      }

      throw error;
    }
  }

  findUserByEmail(email: string) {
    return this.usersRepository.findUserByEmail(email);
  }
}
