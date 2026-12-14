import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const PLAN_PRICING = {
  starter: { amountInr: 49, credits: 15, plan: "starter" },
  premium: { amountInr: 99, credits: 40, plan: "premium" },
  era_plus: { amountInr: 199, credits: 150, plan: "era_plus" },
} as const;

const CheckoutSchema = z.object({
  planId: z.enum(["starter", "premium", "era_plus"]),
  paymentProvider: z.literal("razorpay").default("razorpay"),
});

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transactions:get:${user.id}`,
      limit: 30,
      windowMs: 60_000,
    });

    const { data, error } = await supabase
      .from("transactions")
      .select("id, amount, credits, payment_provider, payment_reference, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      throw new ApiError(500, "TRANSACTIONS_QUERY_FAILED", error.message);
    }

    return NextResponse.json(
      { transactions: data ?? [] },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Creates a pending checkout transaction using server-authoritative INR pricing.
 * Credits are NEVER granted here; only verified payment webhooks may complete a transaction.
 */
export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transactions:post:${user.id}`,
      limit: 10,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = CheckoutSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid plan selection."
      );
    }

    const tier = PLAN_PRICING[parsed.data.planId];
    const paymentReference = `era_ord_${randomUUID().replace(/-/g, "").slice(0, 20)}`;

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        amount: tier.amountInr,
        credits: tier.credits,
        payment_provider: parsed.data.paymentProvider,
        payment_reference: paymentReference,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new ApiError(
        500,
        "CHECKOUT_INIT_FAILED",
        "Unable to initialize payment transaction."
      );
    }

    return NextResponse.json(
      {
        transaction: data,
        message:
          "Pending transaction created. Credits are granted only after verified payment webhook settlement.",
      },
      { status: 201, headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
