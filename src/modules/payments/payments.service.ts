import {
  BadGatewayException,
  HttpStatus,
  Injectable,
  Logger,
  HttpException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { Payment, Rental } from '../../generated/prisma/client.js';
import type { PaymentFiltersDto } from './dto/payment-filters.dto.js';
import type { RentalRequest } from './payments.repository.js';
import { PaymentsRepository } from './payments.repository.js';
import { PaymentRejectedError } from './payment-notification.js';
import type { WebhookHeaders } from './payment-notification.js';
import { StripePixClient } from './stripe/stripe-pix.client.js';
import { StripeWebhookVerifier } from './stripe/stripe-webhook.verifier.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly payments: PaymentsRepository,
    private readonly gateway: StripePixClient,
    private readonly webhook: StripeWebhookVerifier,
  ) {}

  async create(input: RentalRequest) {
    const result = await this.payments.reserve(input);

    if (result.created) {
      this.logger.log({
        paymentId: result.payment.id,
        status: 'PENDING',
        event: 'payment_reserved',
      });
      await this.createCharge(result.payment);
    }

    return {
      payment: await this.get(result.payment.id, input.userId),
      created: result.created,
    };
  }

  async get(id: string, userId: string) {
    const payment = await this.payments.find(id, userId);
    if (!payment) {
      throw new NotFoundException('Pagamento não encontrado');
    }

    return this.toPublicPayment(payment);
  }

  async list(userId: string, filters: PaymentFiltersDto) {
    const payments = await this.payments.list(userId, filters);
    return payments.map((payment) => this.toPublicPayment(payment));
  }

  private toPublicPayment(payment: Payment & { rental: Rental }) {
    const {
      id,
      rentalId,
      amountCents,
      status,
      pixCode,
      rental: { movieId, startsAt, endsAt },
    } = payment;
    return {
      id,
      rentalId,
      movieId,
      amountCents,
      status,
      pixCode,
      startsAt,
      endsAt,
    };
  }

  async handleWebhook(body: Buffer | undefined, headers: WebhookHeaders) {
    const notification = this.webhook.parse(body, headers);
    if (!notification) {
      return;
    }

    try {
      await this.payments.applyNotification(notification);
      this.logger.log({
        paymentId: notification.paymentId,
        event: 'notification_processed',
        requestedStatus: notification.paid ? 'PAID' : 'FAILED',
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new ServiceUnavailableException('Falha ao processar evento');
    }
  }

  private async createCharge(payment: Payment) {
    try {
      const gateway = await this.gateway.create(
        payment.id,
        payment.amountCents,
      );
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
    if (error instanceof PaymentRejectedError) {
      await this.payments.fail(paymentId);
      this.logger.log({ paymentId, event: 'charge_rejected' });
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
