import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  createTemporarySignedUrl,
  deletePrivateObject,
  STORAGE_BUCKETS,
} from "@/lib/supabase/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transformation:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    const { data: transformation, error } = await supabase
      .from("transformations")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !transformation) {
      throw new ApiError(
        404,
        "TRANSFORMATION_NOT_FOUND",
        "Transformation not found or access denied."
      );
    }

    const { data: job } = await supabase
      .from("generation_jobs")
      .select("*")
      .eq("transformation_id", transformation.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const [originalSignedUrl, generatedSignedUrl] = await Promise.all([
      createTemporarySignedUrl({
        bucket: STORAGE_BUCKETS.originals,
        path: transformation.original_image_path,
        expiresInSeconds: 1800,
      }),
      createTemporarySignedUrl({
        bucket: STORAGE_BUCKETS.generated,
        path: transformation.generated_image_path,
        expiresInSeconds: 1800,
      }),
    ]);

    return NextResponse.json(
      {
        transformation: {
          ...transformation,
          original_signed_url: originalSignedUrl,
          generated_signed_url: generatedSignedUrl,
        },
        job,
      },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transformation:delete:${user.id}`,
      limit: 30,
      windowMs: 60_000,
    });

    const scope = new URL(request.url).searchParams.get("scope") || "all";
    if (!["all", "original", "generated"].includes(scope)) {
      throw new ApiError(
        400,
        "INVALID_SCOPE",
        "Delete scope must be one of: all, original, generated."
      );
    }

    // Verify ownership explicitly before deleting any storage object
    const { data: transformation, error } = await supabase
      .from("transformations")
      .select("id, user_id, original_image_path, generated_image_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !transformation) {
      throw new ApiError(
        404,
        "TRANSFORMATION_NOT_FOUND",
        "Transformation not found or access denied."
      );
    }

    if (scope === "original" || scope === "all") {
      await deletePrivateObject(
        STORAGE_BUCKETS.originals,
        transformation.original_image_path
      );
    }

    if (scope === "generated" || scope === "all") {
      await deletePrivateObject(
        STORAGE_BUCKETS.generated,
        transformation.generated_image_path
      );
    }

    if (scope === "original") {
      await supabase
        .from("transformations")
        .update({ original_image_path: null })
        .eq("id", transformation.id)
        .eq("user_id", user.id);
    } else if (scope === "generated") {
      await supabase
        .from("transformations")
        .update({ generated_image_path: null })
        .eq("id", transformation.id)
        .eq("user_id", user.id);
    } else {
      await supabase
        .from("transformations")
        .delete()
        .eq("id", transformation.id)
        .eq("user_id", user.id);
    }

    return NextResponse.json(
      { deleted: true, scope, transformationId: transformation.id },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
