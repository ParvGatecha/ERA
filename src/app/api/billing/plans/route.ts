import { connection, NextResponse } from "next/server";
import { getConfigurablePlans } from "@/lib/billing/plans";
import {
  detectCountryFromRequest,
  getRegionProfileForCountry,
  SELECTABLE_COUNTRIES,
} from "@/lib/billing/regions";
import { getPaymentProvider } from "@/lib/payments/registry";

export async function GET(request: Request) {
  await connection();
  const countryCode = detectCountryFromRequest(request);
  const { profile } = getRegionProfileForCountry(countryCode);
  const plans = getConfigurablePlans(countryCode);

  const razorpay = getPaymentProvider("razorpay");
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const mode = !razorpay.isConfigured()
    ? "unconfigured"
    : keyId.startsWith("rzp_test_")
    ? "test"
    : "live";

  return NextResponse.json({
    countryCode,
    regionLabel: profile.regionLabel,
    currency: profile.currency,
    pppTier: profile.pppTier,
    selectableCountries: SELECTABLE_COUNTRIES,
    plans: Object.values(plans),
    checkout: {
      provider: "razorpay",
      ready: razorpay.isConfigured(),
      mode,
    },
  });
}
