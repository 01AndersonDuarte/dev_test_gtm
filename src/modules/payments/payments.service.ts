import {
  BadGatewayException,
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import Stripe from 'stripe';

import type { Payment } from '../../generated/prisma/client.js';
import type { CreatePaymentDto } from './dto/create-payment.dto.js';
import { PaymentsRepository } from './payments.repository.js';
import { StripePixClient } from './stripe-pix.client.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly payments: PaymentsRepository,
    private readonly stripe: StripePixClient,
  ) {}

  async create(input: CreatePaymentDto, userId: string) {
    const result = await this.payments.reserve(input, userId);

    if (result.created) {
      await this.createCharge(result.payment);
    }

    return {
      payment: await this.get(input.paymentId, userId),
      created: result.created,
    };
  }

  async get(id: string, userId: string) {
    const payment = await this.payments.find(id, userId);
    if (!payment) {
      throw new NotFoundException('Pagamento não encontrado');
    }

    const { movieId, amountCents, status, pixCode, startsAt, endsAt } = payment;
    return { id, movieId, amountCents, status, pixCode, startsAt, endsAt };
  }

  private async createCharge(payment: Payment) {
    try {
      const gateway = await this.stripe.create(payment.id, payment.amountCents);
      await this.payments.saveGateway(
        payment.id,
        gateway.gatewayTradeNo,
        gateway.pixCode,
      );
    } catch (error) {
      await this.handleChargeError(payment.id, error);
    }
  }

  private async handleChargeError(
    paymentId: string,
    error: unknown,
  ): Promise<never> {
    if (
      error instanceof Stripe.errors.StripeInvalidRequestError ||
      error instanceof Stripe.errors.StripeCardError
    ) {
      await this.payments.fail(paymentId);
      throw new BadGatewayException({
        statusCode: HttpStatus.BAD_GATEWAY,
        message: 'Cobrança recusada',
        paymentId,
      });
    }

    throw new ServiceUnavailableException({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      message: 'Resultado da cobrança incerto',
      paymentId,
    });
  }
}
