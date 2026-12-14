import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  createTemporarySignedUrl,
  STORAGE_BUCKETS,
} from "@/lib/supabase/storage";
import { ensureUserProfile } from "@/lib/supabase/profile";

const UpdateProfileSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, "Username must be at least 2 characters.")
      .max(32, "Username cannot exceed 32 characters.")
      .regex(
        /^[a-zA-Z0-9_.-]+$/,
        "Username may only contain letters, numbers, underscores, dots, and hyphens."
      )
      .optional(),
  })
  .strict();

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `profile:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    await ensureUserProfile(user);

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, email, username, avatar_url, credits, subscription_plan, created_at")
      .eq("id", user.id)
      .single();

    if (error) {
      throw new ApiError(
        error.code === "PGRST116" ? 404 : 500,
        error.code === "PGRST116" ? "PROFILE_NOT_FOUND" : "DATABASE_ERROR",
        error.message || "User profile not found."
      );
    }
    if (!profile) {
      throw new ApiError(404, "PROFILE_NOT_FOUND", "User profile not found.");
    }

    const avatarSignedUrl = await createTemporarySignedUrl({
      bucket: STORAGE_BUCKETS.avatars,
      path: profile.avatar_url,
      expiresInSeconds: 3600,
    });

    return NextResponse.json(
      {
        profile: {
          ...profile,
          avatar_signed_url: avatarSignedUrl,
        },
      },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `profile:patch:${user.id}`,
      limit: 20,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = UpdateProfileSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ||
          "Invalid profile payload. Credits and subscription plan cannot be modified directly."
      );
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({
        ...(parsed.data.username !== undefined
          ? { username: parsed.data.username }
          : {}),
      })
      .eq("id", user.id)
      .select("id, email, username, avatar_url, credits, subscription_plan, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ApiError(409, "USERNAME_TAKEN", "That username is already taken.");
      }
      throw new ApiError(500, "PROFILE_UPDATE_FAILED", error.message);
    }

    return NextResponse.json({ profile: data }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}
