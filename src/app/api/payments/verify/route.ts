import { NextResponse } from "next/server";
import { z } from "zod";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { getReferralRewardCredits } from "@/lib/billing/plans";
import { getPaymentProvider } from "@/lib/payments/registry";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const VerifyPaymentSchema = z.object({
  provider: z.literal("razorpay").default("razorpay"),
  orderId: z.string().min(4),
  paymentId: z.string().min(4),
  signature: z.string().min(8),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `payments:verify:${user.id}`,
      limit: 15,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = VerifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Missing payment verification fields."
      );
    }

    const provider = getPaymentProvider(parsed.data.provider);
    if (!provider.isConfigured()) {
      throw new ApiError(
        503,
        "PAYMENT_PROVIDER_NOT_CONFIGURED",
        "Payment provider credentials are not configured."
      );
    }

    // Never trust frontend success alone: verify HMAC signature on the server
    const valid = provider.verifyCheckoutSignature({
      orderId: parsed.data.orderId,
      paymentId: parsed.data.paymentId,
      signature: parsed.data.signature,
    });

    const admin = createSupabaseAdminClient();
    const { data: tx, error: lookupErr } = await admin
      .from("transactions")
      .select("*")
      .eq("provider_order_id", parsed.data.orderId)
      .eq("user_id", user.id)
      .single();

    if (lookupErr || !tx) {
      throw new ApiError(
        404,
        "TRANSACTION_NOT_FOUND",
        "Payment order record not found for your account."
      );
    }

    if (!valid) {
      await admin
        .from("transactions")
        .update({
          status: "failed",
          failure_reason: "Invalid checkout cryptographic signature.",
        })
        .eq("id", tx.id)
        .eq("status", "pending");

      throw new ApiError(
        401,
        "INVALID_PAYMENT_SIGNATURE",
        "Payment signature verification failed."
      );
    }

    const alreadyCompleted = tx.status === "completed";
    const { data: settled, error: settleErr } = await admin.rpc(
      "apply_completed_transaction",
      {
        p_payment_reference: tx.payment_reference,
        p_new_plan: tx.plan_id === "era_plus" ? "era_plus" : null,
        p_provider_payment_id: parsed.data.paymentId,
      }
    );

    if (settleErr || !settled) {
      throw new ApiError(
        400,
        "SETTLEMENT_FAILED",
        "Unable to settle transaction."
      );
    }

    if (!alreadyCompleted) {
      await trackServerEvent(ERA_EVENTS.CREDIT_PURCHASED, user.id, {
        planId: tx.plan_id,
        amountInr: tx.amount,
        credits: tx.credits,
        provider: tx.payment_provider,
      });

      if (tx.plan_id === "era_plus") {
        await trackServerEvent(ERA_EVENTS.SUBSCRIPTION_CONVERTED, user.id, {
          planId: tx.plan_id,
          amountInr: tx.amount,
        });
      }

      // Qualify referral if this user was referred and hasn't qualified yet
      await admin.rpc("qualify_referral_reward", {
        p_referred_user_id: user.id,
        p_qualifying_transformation_id: null,
        p_reward_credits: getReferralRewardCredits(),
      });
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("credits, subscription_plan")
      .eq("id", user.id)
      .single();

    return NextResponse.json(
      {
        verified: true,
        alreadyProcessed: alreadyCompleted,
        transaction: settled,
        credits: profile?.credits ?? null,
        subscription_plan: profile?.subscription_plan ?? null,
      },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
