import { NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/env";
import { getReferralRewardCredits } from "@/lib/billing/plans";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { ensureUserProfile } from "@/lib/supabase/profile";

export async function GET(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `referrals:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    await ensureUserProfile(user);

    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("referral_code")
      .eq("id", user.id)
      .single();

    if (profErr) {
      throw new ApiError(
        profErr.code === "PGRST116" ? 404 : 500,
        profErr.code === "PGRST116" ? "PROFILE_NOT_FOUND" : "DATABASE_ERROR",
        profErr.message || "User profile not found."
      );
    }
    if (!profile) {
      throw new ApiError(404, "PROFILE_NOT_FOUND", "User profile not found.");
    }

    const { data: referrals, error: refErr } = await supabase
      .from("referrals")
      .select(
        "id, status, reward_credits, qualifying_transformation_id, created_at, qualified_at"
      )
      .eq("referrer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (refErr) {
      throw new ApiError(500, "REFERRALS_QUERY_FAILED", refErr.message);
    }

    const list = referrals ?? [];
    const qualified = list.filter((r) => r.status === "qualified");
    const pending = list.filter((r) => r.status === "pending");
    const creditsEarned = qualified.reduce(
      (sum, item) => sum + item.reward_credits,
      0
    );

    const origin = getAppOrigin(request.url);
    const referralCode = profile.referral_code || "";
    const referralUrl = referralCode
      ? `${origin}/register?ref=${encodeURIComponent(referralCode)}`
      : null;

    return NextResponse.json(
      {
        referralCode,
        referralUrl,
        rewardCreditsPerReferral: getReferralRewardCredits(),
        stats: {
          total: list.length,
          pending: pending.length,
          qualified: qualified.length,
          creditsEarned,
        },
        referrals: list,
      },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
