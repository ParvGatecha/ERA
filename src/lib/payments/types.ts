import type { BillingPlanId } from "../billing/plans.ts";
import type { SupportedCurrency } from "../billing/regions.ts";

export type PaymentProviderName = "razorpay";

export interface CreateOrderInput {
  amountInr: number;
  amountMajor?: number;
  currency?: SupportedCurrency;
  countryCode?: string;
  paymentReference: string;
  userId: string;
  planId: Exclude<BillingPlanId, "free">;
  userEmail?: string;
}

export interface CreateOrderResult {
  provider: PaymentProviderName;
  orderId: string;
  amountSubunits: number;
  currency: SupportedCurrency;
  publicKey: string;
}

export interface VerifyCheckoutInput {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  isConfigured(): boolean;
  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;
  verifyCheckoutSignature(input: VerifyCheckoutInput): boolean;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean;
}
