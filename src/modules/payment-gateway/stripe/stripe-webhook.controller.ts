import { Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags } from '@nestjs/swagger';

import { ApiStripeWebhook } from './decorators/stripe-webhook.decorator.js';
import { PaymentsService } from '../../payments/payments.service.js';

@ApiTags('webhooks')
@Controller('webhooks/stripe')
export class StripeWebhookController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @HttpCode(200)
  @ApiStripeWebhook()
  async receive(@Req() req: RawBodyRequest<Request>) {
    await this.payments.handleWebhook(req.rawBody, req.headers);
    return 'success';
  }
}
