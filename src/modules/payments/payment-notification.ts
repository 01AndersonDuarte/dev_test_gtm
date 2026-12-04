export type WebhookHeaders = Record<string, string | string[] | undefined>;

export interface PaymentNotification {
  paymentId: string;
  gatewayId: string;
  amount: number;
  currency: string;
  paid: boolean;
}

export class PaymentRejectedError extends Error {}
