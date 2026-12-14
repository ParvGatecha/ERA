import { NextResponse } from "next/server";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { getReferralRewardCredits } from "@/lib/billing/plans";
import { getPaymentProvider } from "@/lib/payments/registry";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        receipt?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature =
      request.headers.get("x-razorpay-signature") ||
      request.headers.get("x-era-signature");
    const eventId =
      request.headers.get("x-razorpay-event-id") ||
      request.headers.get("x-era-event-id");

    const provider = getPaymentProvider("razorpay");
    if (
      !process.env.RAZORPAY_WEBHOOK_SECRET &&
      !process.env.PAYMENT_WEBHOOK_SECRET
    ) {
      throw new ApiError(
        503,
        "WEBHOOK_SECRET_NOT_CONFIGURED",
        "RAZORPAY_WEBHOOK_SECRET / PAYMENT_WEBHOOK_SECRET is not configured."
      );
    }

    if (!provider.verifyWebhookSignature(rawBody, signature)) {
      throw new ApiError(401, "INVALID_SIGNATURE", "Invalid webhook signature.");
    }

    let body: RazorpayWebhookPayload;
    try {
      body = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      throw new ApiError(400, "INVALID_JSON", "Malformed JSON webhook body.");
    }

    const eventType = body.event || "unknown";
    const paymentEntity = body.payload?.payment?.entity;
    const orderEntity = body.payload?.order?.entity;
    const orderId = paymentEntity?.order_id || orderEntity?.id;
    const paymentId = paymentEntity?.id || null;

    const admin = createSupabaseAdminClient();

    // Duplicate webhook protection via unique (provider, event_id)
    const dedupEventId =
      eventId || `${eventType}:${orderId || "no-order"}:${paymentId || "no-pay"}`;

    const { error: dedupErr } = await admin
      .from("payment_webhook_events")
      .insert({
        provider: "razorpay",
        event_id: dedupEventId,
        event_type: eventType,
      });

    if (dedupErr) {
      if (dedupErr.code === "23505") {
        return NextResponse.json({
          received: true,
          duplicateIgnored: true,
        });
      }
      throw new ApiError(500, "WEBHOOK_LOG_FAILED", dedupErr.message);
    }

    if (!orderId) {
      return NextResponse.json({ received: true, ignored: "missing_order_id" });
    }

    const { data: tx } = await admin
      .from("transactions")
      .select("*")
      .eq("provider_order_id", orderId)
      .maybeSingle();

    if (!tx) {
      return NextResponse.json({ received: true, ignored: "order_not_found" });
    }

    if (eventType === "payment.failed") {
      await admin
        .from("transactions")
        .update({
          status: "failed",
          provider_payment_id: paymentId,
          failure_reason:
            paymentEntity?.error_description?.slice(0, 300) ||
            "Payment failed at gateway.",
        })
        .eq("id", tx.id)
        .eq("status", "pending");

      return NextResponse.json({ received: true, status: "failed" });
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const wasPending = tx.status === "pending";
      const { data: settled, error: settleErr } = await admin.rpc(
        "apply_completed_transaction",
        {
          p_payment_reference: tx.payment_reference,
          p_new_plan: tx.plan_id === "era_plus" ? "era_plus" : null,
          p_provider_payment_id: paymentId,
        }
      );

      if (settleErr) {
        throw new ApiError(400, "SETTLEMENT_FAILED", settleErr.message);
      }

      if (wasPending) {
        await trackServerEvent(ERA_EVENTS.CREDIT_PURCHASED, tx.user_id, {
          planId: tx.plan_id,
          amountInr: tx.amount,
          credits: tx.credits,
          provider: "razorpay",
          source: "webhook",
        });

        if (tx.plan_id === "era_plus") {
          await trackServerEvent(
            ERA_EVENTS.SUBSCRIPTION_CONVERTED,
            tx.user_id,
            { planId: tx.plan_id, amountInr: tx.amount, source: "webhook" }
          );
        }

        await admin.rpc("qualify_referral_reward", {
          p_referred_user_id: tx.user_id,
          p_qualifying_transformation_id: null,
          p_reward_credits: getReferralRewardCredits(),
        });
      }

      return NextResponse.json({
        received: true,
        settled: true,
        transaction: settled,
      });
    }

    return NextResponse.json({ received: true, ignored: eventType });
  } catch (error) {
    return errorResponse(error);
  }
}
