import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  createTemporarySignedUrl,
  STORAGE_BUCKETS,
} from "@/lib/supabase/storage";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `signed-url:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    const url = new URL(request.url);
    const kind = url.searchParams.get("kind") === "original" ? "original" : "generated";
    const intent = url.searchParams.get("intent") === "download" ? "download" : "share";

    // Strictly validate ownership before issuing temporary signed URL
    const { data: transformation, error } = await supabase
      .from("transformations")
      .select("id, user_id, original_image_path, generated_image_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !transformation) {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "You do not have permission to access this image."
      );
    }

    const bucket =
      kind === "original"
        ? STORAGE_BUCKETS.originals
        : STORAGE_BUCKETS.generated;
    const objectPath =
      kind === "original"
        ? transformation.original_image_path
        : transformation.generated_image_path;

    if (!objectPath) {
      throw new ApiError(
        404,
        "IMAGE_NOT_AVAILABLE",
        `No ${kind} image is available for this transformation.`
      );
    }

    const expiresInSeconds = intent === "download" ? 300 : 900;
    const signedUrl = await createTemporarySignedUrl({
      bucket,
      path: objectPath,
      expiresInSeconds,
      downloadFileName:
        intent === "download" ? `era-${kind}-${transformation.id}.jpg` : undefined,
    });

    if (!signedUrl) {
      throw new ApiError(
        500,
        "SIGNED_URL_FAILED",
        "Unable to generate temporary access URL."
      );
    }

    return NextResponse.json(
      {
        signedUrl,
        expiresInSeconds,
        kind,
        intent,
      },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
