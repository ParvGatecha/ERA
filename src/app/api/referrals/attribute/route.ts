import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { getReferralRewardCredits } from "@/lib/billing/plans";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ensureUserProfile } from "@/lib/supabase/profile";

const AttributeSchema = z.object({
  referralCode: z.string().trim().min(4).max(24),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `referrals:attribute:${user.id}`,
      limit: 10,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = AttributeSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, "INVALID_REFERRAL_CODE", "Invalid referral code.");
    }

    const code = parsed.data.referralCode.toUpperCase();
    const admin = createSupabaseAdminClient();

    const currentProfile = await ensureUserProfile(user);

    if (currentProfile.referred_by) {
      return NextResponse.json(
        { attributed: false, reason: "already_attributed" },
        { headers: rate.headers }
      );
    }

    const { data: referrer } = await admin
      .from("profiles")
      .select("id, email, referral_code")
      .eq("referral_code", code)
      .maybeSingle();

    if (!referrer) {
      throw new ApiError(404, "REFERRER_NOT_FOUND", "Referral code not found.");
    }

    // Abuse prevention 1: self-referral block
    if (referrer.id === user.id) {
      throw new ApiError(
        400,
        "SELF_REFERRAL_FORBIDDEN",
        "You cannot use your own referral code."
      );
    }

    // Abuse prevention 2: email plus-alias check (e.g. name+1@gmail.com)
    const canonical = (addr: string) => {
      const [local, domain] = addr.toLowerCase().split("@");
      return `${(local || "").split("+")[0]}@${domain || ""}`;
    };
    if (canonical(referrer.email) === canonical(currentProfile.email)) {
      throw new ApiError(
        400,
        "SELF_REFERRAL_FORBIDDEN",
        "Referral cannot share the same canonical email address."
      );
    }

    // Abuse prevention 3: IP rate check (max 3 pending/qualified referrals from same IP hash)
    const clientIp = getClientIp(request);
    const ipHash = createHash("sha256")
      .update(`${clientIp}:${process.env.SUPABASE_SERVICE_ROLE_KEY || "era"}`)
      .digest("hex");

    const { count: ipCount } = await admin
      .from("referrals")
      .select("id", { count: "exact", head: true })
      .eq("signup_ip_hash", ipHash);

    if ((ipCount ?? 0) >= 3) {
      throw new ApiError(
        429,
        "REFERRAL_ABUSE_GUARD",
        "Referral limit reached for this network."
      );
    }

    const { error: insertErr } = await admin.from("referrals").insert({
      referrer_id: referrer.id,
      referred_user_id: user.id,
      referral_code: code,
      status: "pending",
      reward_credits: getReferralRewardCredits(),
      signup_ip_hash: ipHash,
    });

    if (insertErr) {
      if (insertErr.code === "23505") {
        return NextResponse.json(
          { attributed: false, reason: "already_attributed" },
          { headers: rate.headers }
        );
      }
      throw new ApiError(500, "REFERRAL_CREATE_FAILED", insertErr.message);
    }

    await admin
      .from("profiles")
      .update({ referred_by: referrer.id })
      .eq("id", user.id);

    await trackServerEvent(ERA_EVENTS.REFERRAL_SIGNUP, user.id, {
      referrerId: referrer.id,
      referralCode: code,
    });

    return NextResponse.json(
      {
        attributed: true,
        status: "pending",
        message:
          "Referral attributed. Reward credits unlock after your first completed transformation or credit purchase.",
      },
      { status: 201, headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
