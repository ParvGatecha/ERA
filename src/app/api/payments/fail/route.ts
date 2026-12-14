import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const FailPaymentSchema = z.object({
  orderId: z.string().min(4),
  paymentId: z.string().optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `payments:fail:${user.id}`,
      limit: 20,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = FailPaymentSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, "VALIDATION_ERROR", "Invalid failure report.");
    }

    const admin = createSupabaseAdminClient();
    const { data: tx } = await admin
      .from("transactions")
      .select("id, status")
      .eq("provider_order_id", parsed.data.orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!tx) {
      return NextResponse.json({ updated: false }, { headers: rate.headers });
    }

    if (tx.status === "pending") {
      await admin
        .from("transactions")
        .update({
          status: "failed",
          provider_payment_id: parsed.data.paymentId ?? null,
          failure_reason:
            parsed.data.reason || "Payment was cancelled or failed at checkout.",
        })
        .eq("id", tx.id)
        .eq("status", "pending");
    }

    return NextResponse.json({ updated: true }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}
