import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getConfigurablePlans } from "@/lib/billing/plans";
import { detectCountryFromRequest } from "@/lib/billing/regions";
import { getPaymentProvider } from "@/lib/payments/registry";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ensureUserProfile } from "@/lib/supabase/profile";

const CreateOrderSchema = z.object({
  planId: z.enum(["starter", "premium", "era_plus"]),
  provider: z.literal("razorpay").default("razorpay"),
  countryCode: z.string().trim().length(2).optional(),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `payments:orders:${user.id}`,
      limit: 12,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = CreateOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid plan selection."
      );
    }

    const resolvedCountry = detectCountryFromRequest(
      request,
      parsed.data.countryCode
    );
    const plans = getConfigurablePlans(resolvedCountry);
    const plan = plans[parsed.data.planId];
    const provider = getPaymentProvider(parsed.data.provider);

    if (!provider.isConfigured()) {
      throw new ApiError(
        503,
        "PAYMENT_PROVIDER_NOT_CONFIGURED",
        `Payment provider "${provider.name}" is not configured. Add Razorpay API keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) to your environment.`
      );
    }

    await ensureUserProfile(user);

    const paymentReference = `era_rcpt_${randomUUID().replace(/-/g, "").slice(0, 18)}`;

    const order = await provider.createOrder({
      amountInr: plan.priceInr,
      amountMajor: plan.localPrice,
      currency: plan.currency,
      countryCode: plan.countryCode,
      paymentReference,
      userId: user.id,
      planId: parsed.data.planId,
      userEmail: user.email,
    });

    const admin = createSupabaseAdminClient();
    const { data: tx, error } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        amount: plan.priceInr,
        credits: plan.credits,
        payment_provider: provider.name,
        payment_reference: paymentReference,
        plan_id: plan.id,
        provider_order_id: order.orderId,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !tx) {
      throw new ApiError(
        500,
        "TRANSACTION_PERSIST_FAILED",
        error?.message || "Unable to persist pending payment order."
      );
    }

    return NextResponse.json(
      {
        transactionId: tx.id,
        paymentReference,
        orderId: order.orderId,
        amountSubunits: order.amountSubunits,
        currency: order.currency,
        provider: order.provider,
        publicKey: order.publicKey,
        planName: plan.name,
        credits: plan.credits,
        priceDisplay: plan.priceDisplay,
        countryCode: plan.countryCode,
      },
      { status: 201, headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
