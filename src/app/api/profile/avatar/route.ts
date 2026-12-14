import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { validateImageUpload } from "@/lib/security/upload";
import {
  buildAvatarPath,
  createTemporarySignedUrl,
  deletePrivateObject,
  STORAGE_BUCKETS,
  uploadPrivateObject,
} from "@/lib/supabase/storage";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `avatar:post:${user.id}`,
      limit: 10,
      windowMs: 60_000,
    });

    const formData = await request.formData();
    const validated = await validateImageUpload(formData.get("avatar"), "avatar");

    const { data: currentProfile } = await supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", user.id)
      .single();

    const newPath = buildAvatarPath(user.id, validated.extension);

    await uploadPrivateObject({
      bucket: STORAGE_BUCKETS.avatars,
      path: newPath,
      buffer: validated.buffer,
      contentType: validated.mimeType,
      upsert: true,
    });

    if (currentProfile?.avatar_url && currentProfile.avatar_url !== newPath) {
      await deletePrivateObject(
        STORAGE_BUCKETS.avatars,
        currentProfile.avatar_url
      ).catch(() => undefined);
    }

    const { error: updateErr } = await supabase
      .from("profiles")
      .update({ avatar_url: newPath })
      .eq("id", user.id);

    if (updateErr) {
      throw new ApiError(500, "AVATAR_DB_UPDATE_FAILED", updateErr.message);
    }

    const signedUrl = await createTemporarySignedUrl({
      bucket: STORAGE_BUCKETS.avatars,
      path: newPath,
      expiresInSeconds: 3600,
    });

    return NextResponse.json(
      {
        avatar_path: newPath,
        avatar_signed_url: signedUrl,
      },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE() {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `avatar:delete:${user.id}`,
      limit: 10,
      windowMs: 60_000,
    });

    const { data: profile } = await supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", user.id)
      .single();

    if (profile?.avatar_url) {
      await deletePrivateObject(STORAGE_BUCKETS.avatars, profile.avatar_url);
      await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", user.id);
    }

    return NextResponse.json({ deleted: true }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}
