import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getAppOrigin } from "@/lib/env";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { STORAGE_BUCKETS } from "@/lib/supabase/storage";

const PUBLIC_SHARES_BUCKET = "era-public-shares";

const CreateShareSchema = z.object({
  transformationId: z.string().uuid("Invalid transformation ID."),
});

export async function GET(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `shares:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    const { data, error } = await supabase
      .from("public_shares")
      .select(
        "id, share_slug, transformation_id, template_id, public_image_path, is_active, view_count, created_at"
      )
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      throw new ApiError(500, "SHARES_QUERY_FAILED", error.message);
    }

    const admin = createSupabaseAdminClient();
    const origin = getAppOrigin(request.url);

    const shares = (data ?? []).map((item) => {
      const { data: pub } = admin.storage
        .from(PUBLIC_SHARES_BUCKET)
        .getPublicUrl(item.public_image_path);
      return {
        ...item,
        publicUrl: `${origin}/share/${item.share_slug}`,
        publicImageUrl: pub.publicUrl,
      };
    });

    return NextResponse.json({ shares }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Opt-in viral public share creation.
 * STRICT PRIVACY INVARIANT: Copies ONLY `generated_image_path` — NEVER `original_image_path`.
 */
export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `shares:post:${user.id}`,
      limit: 20,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = CreateShareSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, "VALIDATION_ERROR", "Invalid transformation ID.");
    }

    const { data: transformation, error: transErr } = await supabase
      .from("transformations")
      .select(
        "id, user_id, template_id, generated_image_path, status"
      )
      .eq("id", parsed.data.transformationId)
      .eq("user_id", user.id)
      .single();

    if (transErr || !transformation) {
      throw new ApiError(
        404,
        "TRANSFORMATION_NOT_FOUND",
        "Transformation not found or access denied."
      );
    }

    if (
      transformation.status !== "completed" ||
      !transformation.generated_image_path
    ) {
      throw new ApiError(
        400,
        "GENERATED_IMAGE_REQUIRED",
        "Only completed transformations with a generated image can be shared publicly."
      );
    }

    const admin = createSupabaseAdminClient();
    const origin = getAppOrigin(request.url);

    // Return existing active share if already created
    const { data: existingShare } = await admin
      .from("public_shares")
      .select("*")
      .eq("transformation_id", transformation.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingShare && existingShare.is_active) {
      const { data: pub } = admin.storage
        .from(PUBLIC_SHARES_BUCKET)
        .getPublicUrl(existingShare.public_image_path);
      return NextResponse.json(
        {
          share: existingShare,
          publicUrl: `${origin}/share/${existingShare.share_slug}`,
          publicImageUrl: pub.publicUrl,
        },
        { headers: rate.headers }
      );
    }

    // Download ONLY generated output from private `era-generated` bucket
    const { data: genBlob, error: dlErr } = await admin.storage
      .from(STORAGE_BUCKETS.generated)
      .download(transformation.generated_image_path);

    if (dlErr || !genBlob) {
      throw new ApiError(
        500,
        "SHARE_IMAGE_UNAVAILABLE",
        "Could not prepare generated portrait for sharing."
      );
    }

    const shareSlug = `era-${randomBytes(4).toString("hex")}`;
    const publicImagePath = `${shareSlug}.jpg`;
    const buffer = Buffer.from(await genBlob.arrayBuffer());

    const { error: upErr } = await admin.storage
      .from(PUBLIC_SHARES_BUCKET)
      .upload(publicImagePath, buffer, {
        contentType: "image/jpeg",
        upsert: true,
        cacheControl: "31536000",
      });

    if (upErr) {
      throw new ApiError(
        500,
        "SHARE_UPLOAD_FAILED",
        "Failed to publish shareable image."
      );
    }

    const { data: share, error: insertErr } = await admin
      .from("public_shares")
      .upsert(
        {
          share_slug: shareSlug,
          transformation_id: transformation.id,
          user_id: user.id,
          template_id: transformation.template_id,
          public_image_path: publicImagePath,
          is_active: true,
        },
        { onConflict: "transformation_id" }
      )
      .select("*")
      .single();

    if (insertErr || !share) {
      throw new ApiError(500, "SHARE_RECORD_FAILED", "Could not create share link.");
    }

    await trackServerEvent(ERA_EVENTS.RESULT_SHARED, user.id, {
      transformationId: transformation.id,
      shareSlug: share.share_slug,
      channel: "public_link",
    });

    const { data: pub } = admin.storage
      .from(PUBLIC_SHARES_BUCKET)
      .getPublicUrl(share.public_image_path);

    return NextResponse.json(
      {
        share,
        publicUrl: `${origin}/share/${share.share_slug}`,
        publicImageUrl: pub.publicUrl,
      },
      { status: 201, headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
