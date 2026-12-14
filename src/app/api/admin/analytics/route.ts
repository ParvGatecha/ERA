import { NextResponse } from "next/server";
import { ALL_ERA_EVENT_NAMES } from "@/lib/analytics/events";
import { isAdminEmail } from "@/lib/security/admin-auth";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const { user } = await requireAuthenticatedUser();
    if (!isAdminEmail(user.email)) {
      throw new ApiError(
        403,
        "ADMIN_ACCESS_REQUIRED",
        "Admin analytics access is restricted to authorized team emails."
      );
    }

    const admin = createSupabaseAdminClient();

    const [
      usersRes,
      plusRes,
      txRes,
      sharesRes,
      referralsRes,
      eventsRes,
    ] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("subscription_plan", "era_plus"),
      admin
        .from("transactions")
        .select("amount, status, plan_id")
        .eq("status", "completed"),
      admin
        .from("public_shares")
        .select("id, view_count")
        .eq("is_active", true),
      admin.from("referrals").select("status, reward_credits"),
      admin
        .from("analytics_events")
        .select("id, event_name, user_id, properties, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    const completedTransactions = txRes.data ?? [];
    const totalRevenueInr = completedTransactions.reduce(
      (sum, t) => sum + (t.amount || 0),
      0
    );

    const referrals = referralsRes.data ?? [];
    const qualifiedReferrals = referrals.filter(
      (r) => r.status === "qualified"
    ).length;

    const eventCounts = Object.fromEntries(
      ALL_ERA_EVENT_NAMES.map((name) => [name, 0])
    ) as Record<string, number>;

    for (const ev of eventsRes.data ?? []) {
      eventCounts[ev.event_name] = (eventCounts[ev.event_name] || 0) + 1;
    }

    return NextResponse.json({
      summary: {
        totalUsers: usersRes.count ?? 0,
        eraPlusSubscribers: plusRes.count ?? 0,
        totalRevenueInr,
        completedOrders: completedTransactions.length,
        activePublicShares: (sharesRes.data ?? []).length,
        totalShareViews: (sharesRes.data ?? []).reduce(
          (sum, s) => sum + (s.view_count || 0),
          0
        ),
        totalReferrals: referrals.length,
        qualifiedReferrals,
      },
      eventCounts,
      recentEvents: (eventsRes.data ?? []).slice(0, 40),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
