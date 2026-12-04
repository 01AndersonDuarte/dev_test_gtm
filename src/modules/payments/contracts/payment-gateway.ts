export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export type WebhookHeaders = Record<string, string | string[] | undefined>;

export interface PaymentNotification {
  paymentId: string;
  gatewayId: string;
  amount: number;
  currency: string;
  paid: boolean;
}

export interface PaymentGateway {
  create(
    id: string,
    amount: number,
  ): Promise<{ gatewayTradeNo: string; pixCode: string }>;
  parseWebhook(
    body: Buffer | undefined,
    headers: WebhookHeaders,
  ): PaymentNotification | null;
}

export class PaymentRejectedError extends Error {}
