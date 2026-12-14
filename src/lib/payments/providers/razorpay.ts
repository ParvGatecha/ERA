import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ApiError } from "../../security/api-error.ts";
import type {
  CreateOrderInput,
  CreateOrderResult,
  PaymentProvider,
  VerifyCheckoutInput,
} from "../types.ts";

export class RazorpayPaymentProvider implements PaymentProvider {
  public readonly name = "razorpay" as const;

  private getCredentials() {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    return { keyId, keySecret };
  }

  public isConfigured(): boolean {
    const { keyId, keySecret } = this.getCredentials();
    return Boolean(keyId && keySecret);
  }

  public async createOrder(
    input: CreateOrderInput
  ): Promise<CreateOrderResult> {
    const { keyId, keySecret } = this.getCredentials();
    if (!keyId || !keySecret) {
      throw new ApiError(
        503,
        "RAZORPAY_NOT_CONFIGURED",
        "Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env."
      );
    }

    const client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const currency = input.currency ?? "INR";
    const majorAmount = input.amountMajor ?? input.amountInr;
    const amountSubunits = Math.round(majorAmount * 100);
    let order: { id: string; amount: string | number };
    try {
      order = await client.orders.create({
        amount: amountSubunits,
        currency,
        receipt: input.paymentReference,
        notes: {
          userId: input.userId,
          planId: input.planId,
          countryCode: input.countryCode || "IN",
          chargedCurrency: currency,
          chargedAmount: String(majorAmount),
        },
      });
    } catch (err) {
      const description =
        (err as { error?: { description?: string }; message?: string })?.error
          ?.description ||
        (err as { message?: string })?.message ||
        "Razorpay failed to create payment order.";
      throw new ApiError(502, "RAZORPAY_ORDER_FAILED", description);
    }

    return {
      provider: "razorpay",
      orderId: order.id,
      amountSubunits: Number(order.amount),
      currency,
      publicKey: keyId,
    };
  }

  public verifyCheckoutSignature(input: VerifyCheckoutInput): boolean {
    const { keySecret } = this.getCredentials();
    if (!keySecret) return false;

    const payload = `${input.orderId}|${input.paymentId}`;
    const expected = createHmac("sha256", keySecret)
      .update(payload)
      .digest("hex");

    const expectedBuf = Buffer.from(expected, "utf8");
    const providedBuf = Buffer.from(input.signature.trim(), "utf8");

    return (
      expectedBuf.length === providedBuf.length &&
      timingSafeEqual(expectedBuf, providedBuf)
    );
  }

  public verifyWebhookSignature(
    rawBody: string,
    signatureHeader: string | null
  ): boolean {
    const secret =
      process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
      process.env.PAYMENT_WEBHOOK_SECRET?.trim();
    if (!secret || !signatureHeader) return false;

    const expected = createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");
    const providedBuf = Buffer.from(signatureHeader.trim(), "utf8");

    return (
      expectedBuf.length === providedBuf.length &&
      timingSafeEqual(expectedBuf, providedBuf)
    );
  }
}
