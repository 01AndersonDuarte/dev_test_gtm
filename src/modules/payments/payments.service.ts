import {
  BadGatewayException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import Stripe from 'stripe';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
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
      try {
        const gateway = await this.stripe.create(
          result.payment.id,
          result.payment.amountCents,
        );
        await this.payments.saveGateway(
          result.payment.id,
          gateway.gatewayTradeNo,
          gateway.pixCode,
        );
      } catch (error) {
        if (
          error instanceof Stripe.errors.StripeInvalidRequestError ||
          error instanceof Stripe.errors.StripeCardError
        ) {
          await this.payments.fail(result.payment.id);
          throw new BadGatewayException({
            statusCode: 502,
            message: 'Cobrança recusada',
            paymentId: input.paymentId,
          });
        }
        throw new ServiceUnavailableException({
          statusCode: 503,
          message: 'Resultado da cobrança incerto',
          paymentId: input.paymentId,
        });
      }
    }
    return {
      payment: await this.get(input.paymentId, userId),
      created: result.created,
    };
  }

  async get(id: string, userId: string) {
    const payment = await this.payments.find(id, userId);
    if (!payment) throw new NotFoundException('Pagamento não encontrado');
    const { movieId, amountCents, status, pixCode, startsAt, endsAt } = payment;
    return { id, movieId, amountCents, status, pixCode, startsAt, endsAt };
  }
}
