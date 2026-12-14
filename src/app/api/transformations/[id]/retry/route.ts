import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getImageGenerationProvider } from "@/lib/ai/registry";
import { executeTransformationJob } from "@/lib/ai/execute-transformation";
import { STORAGE_BUCKETS } from "@/lib/supabase/storage";
import { detectMagicImageMime } from "@/lib/security/upload";

export const maxDuration = 60;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transformations:retry:${user.id}`,
      limit: 10,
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

    if (transformation.status === "completed") {
      throw new ApiError(
        409,
        "ALREADY_COMPLETED",
        "This transformation has already completed."
      );
    }

    if (transformation.status === "processing") {
      throw new ApiError(
        409,
        "GENERATION_IN_PROGRESS",
        "This transformation is currently processing."
      );
    }

    if (!transformation.original_image_path) {
      throw new ApiError(
        400,
        "MISSING_ORIGINAL_IMAGE",
        "Original uploaded photograph is no longer available in private storage."
      );
    }

    const provider = getImageGenerationProvider();
    if (!provider.isConfigured()) {
      const hint =
        provider.getConfigurationHint?.() ??
        "Configure an AI provider in .env.";
      throw new ApiError(
        503,
        "PROVIDER_NOT_CONFIGURED",
        `Image generation provider "${provider.name}" is missing API credentials. ${hint}`
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: template, error: tplError } = await admin
      .from("templates")
      .select("id, slug, name, prompt_template, credit_cost, is_active")
      .eq("id", transformation.template_id)
      .single();

    if (tplError || !template) {
      throw new ApiError(404, "TEMPLATE_NOT_FOUND", "Template not found.");
    }

    // Download original private image from Supabase Storage
    const { data: blob, error: dlErr } = await admin.storage
      .from(STORAGE_BUCKETS.originals)
      .download(transformation.original_image_path);

    if (dlErr || !blob) {
      throw new ApiError(
        500,
        "STORAGE_DOWNLOAD_FAILED",
        "Could not retrieve original photograph from private storage."
      );
    }

    const referenceImage = Buffer.from(await blob.arrayBuffer());
    const referenceMimeType = detectMagicImageMime(referenceImage);
    if (!referenceMimeType) {
      throw new ApiError(
        422,
        "INVALID_STORED_IMAGE",
        "Stored reference image failed format verification."
      );
    }

    // Never charge twice:
    // Only deduct credits if prior failure already refunded them (credits_refunded = true)
    // or if no credit had been charged yet.
    const needsCharge =
      !transformation.credit_charged || transformation.credits_refunded;

    if (needsCharge && transformation.generation_cost > 0) {
      const { error: deductErr } = await admin.rpc("deduct_user_credits", {
        p_user_id: user.id,
        p_amount: transformation.generation_cost,
      });

      if (deductErr) {
        if (deductErr.message.includes("INSUFFICIENT_CREDITS")) {
          throw new ApiError(
            402,
            "INSUFFICIENT_CREDITS",
            `Retrying requires ${transformation.generation_cost} credit(s).`
          );
        }
        throw new ApiError(
          500,
          "CREDIT_DEDUCTION_FAILED",
          "Failed to verify credit balance for retry."
        );
      }
    }

    const { data: updatedTrans } = await admin
      .from("transformations")
      .update({
        status: "processing",
        credit_charged: true,
        credits_refunded: false,
        retry_count: transformation.retry_count + 1,
      })
      .eq("id", transformation.id)
      .select("*")
      .single();

    const { data: job, error: jobErr } = await admin
      .from("generation_jobs")
      .insert({
        user_id: user.id,
        transformation_id: transformation.id,
        status: "running",
      })
      .select("*")
      .single();

    if (jobErr || !job) {
      if (needsCharge && transformation.generation_cost > 0) {
        await admin.rpc("refund_user_credits", {
          p_user_id: user.id,
          p_amount: transformation.generation_cost,
        });
      }
      throw new ApiError(
        500,
        "JOB_CREATE_FAILED",
        "Could not create retry generation job."
      );
    }

    const outcome = await executeTransformationJob({
      transformation: updatedTrans ?? transformation,
      template,
      referenceImage,
      referenceMimeType,
      referenceFileName:
        transformation.original_image_path.split("/").pop() || "source.jpg",
      jobId: job.id,
      chargedThisAttempt: needsCharge,
      provider,
    });

    return NextResponse.json(outcome, {
      status: outcome.ok ? 200 : outcome.httpStatus,
      headers: rate.headers,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
