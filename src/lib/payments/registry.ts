import { ApiError } from "../security/api-error.ts";
import { RazorpayPaymentProvider } from "./providers/razorpay.ts";
import type {
  PaymentProvider,
  PaymentProviderName,
} from "./types.ts";

const registry = new Map<PaymentProviderName, () => PaymentProvider>([
  ["razorpay", () => new RazorpayPaymentProvider()],
]);

export function getPaymentProvider(
  name: PaymentProviderName = "razorpay"
): PaymentProvider {
  const factory = registry.get(name);
  if (!factory) {
    throw new ApiError(
      400,
      "UNSUPPORTED_PAYMENT_PROVIDER",
      `Payment provider "${name}" is not supported.`
    );
  }
  return factory();
}
