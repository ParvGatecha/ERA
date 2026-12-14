import { randomBytes } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { getConfigurablePlans } from "@/lib/billing/plans";
import { ApiError } from "@/lib/security/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ProfileRow } from "@/types/database";

/**
 * Ensures an authenticated Supabase Auth user has a corresponding row in
 * `public.profiles` and a default `Favorites` collection. Also surfaces
 * PostgreSQL permission errors clearly rather than masking them as 404s.
 */
export async function ensureUserProfile(user: User): Promise<ProfileRow> {
  const admin = createSupabaseAdminClient();
  const { data: existing, error: selectErr } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (selectErr) {
    throw new ApiError(
      500,
      "DATABASE_ERROR",
      `Supabase database error (${selectErr.code || "QUERY_FAILED"}): ${selectErr.message}. Run the Supabase SQL setup/permissions script in SQL Editor.`
    );
  }

  if (existing) {
    return existing;
  }

  const emailLocal = (user.email || "").split("@")[0]?.trim();
  const metaUsername =
    typeof user.user_metadata?.username === "string"
      ? user.user_metadata.username.trim()
      : "";
  const baseName = (metaUsername || emailLocal || "creator")
    .replace(/[^a-zA-Z0-9_.-]/g, "")
    .slice(0, 24);
  const username = `${baseName || "creator"}_${user.id.slice(0, 4)}`;
  const referralCode = randomBytes(4).toString("hex").toUpperCase();
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : null;

  const freeIntroCredits = getConfigurablePlans().free.credits;

  const { error: upsertErr } = await admin.from("profiles").upsert(
    {
      id: user.id,
      email: user.email || `${user.id}@users.era.local`,
      username,
      avatar_url: avatarUrl,
      credits: freeIntroCredits,
      subscription_plan: "free",
      referral_code: referralCode,
    },
    { onConflict: "id", ignoreDuplicates: true }
  );

  if (upsertErr) {
    throw new ApiError(
      500,
      "PROFILE_PROVISION_FAILED",
      `Failed to provision profile (${upsertErr.code || "ERROR"}): ${upsertErr.message}`
    );
  }

  await admin.from("saved_collections").upsert(
    {
      user_id: user.id,
      name: "Favorites",
      is_premium: false,
    },
    { onConflict: "user_id,name", ignoreDuplicates: true }
  );

  const { data: created, error: refetchErr } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (refetchErr || !created) {
    throw new ApiError(
      500,
      "PROFILE_PROVISION_FAILED",
      refetchErr?.message || "Could not load provisioned user profile."
    );
  }

  return created;
}
