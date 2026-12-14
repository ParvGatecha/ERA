import { ERA_EVENTS } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { getReferralRewardCredits } from "@/lib/billing/plans";
import { ApiError } from "@/lib/security/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { TransactionRow } from "@/types/database";

/**
 * Shared atomic settlement helper used by Razorpay checkout verification
 * and server webhooks.
 * Uses PostgreSQL's apply_completed_transaction RPC so concurrent calls settle once.
 */
export async function settleCompletedTransaction(params: {
  transaction: Pick<
    TransactionRow,
    "user_id" | "payment_reference" | "plan_id" | "amount" | "credits" | "payment_provider" | "status"
  >;
  providerPaymentId: string | null;
  source: "checkout" | "webhook";
}) {
  const { transaction, providerPaymentId, source } = params;
  const admin = createSupabaseAdminClient();
  const wasPending = transaction.status === "pending";

  const { data: settled, error: settleErr } = await admin.rpc(
    "apply_completed_transaction",
    {
      p_payment_reference: transaction.payment_reference,
      p_new_plan: transaction.plan_id === "era_plus" ? "era_plus" : null,
      p_provider_payment_id: providerPaymentId,
    }
  );

  if (settleErr || !settled) {
    throw new ApiError(
      400,
      "SETTLEMENT_FAILED",
      settleErr?.message || "Unable to settle transaction."
    );
  }

  if (wasPending) {
    await trackServerEvent(ERA_EVENTS.CREDIT_PURCHASED, transaction.user_id, {
      planId: transaction.plan_id,
      amountInr: transaction.amount,
      credits: transaction.credits,
      provider: transaction.payment_provider,
      source,
    });

    if (transaction.plan_id === "era_plus") {
      await trackServerEvent(
        ERA_EVENTS.SUBSCRIPTION_CONVERTED,
        transaction.user_id,
        {
          planId: transaction.plan_id,
          amountInr: transaction.amount,
          source,
        }
      );
    }

    await admin.rpc("qualify_referral_reward", {
      p_referred_user_id: transaction.user_id,
      p_qualifying_transformation_id: null,
      p_reward_credits: getReferralRewardCredits(),
    });
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("credits, subscription_plan")
    .eq("id", transaction.user_id)
    .single();

  return {
    settled,
    alreadyProcessed: !wasPending,
    credits: profile?.credits ?? null,
    subscriptionPlan: profile?.subscription_plan ?? null,
  };
}
