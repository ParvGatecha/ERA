import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { getReferralRewardCredits } from "@/lib/billing/plans";
import { buildStructuredPrompt, getPromptTemplateSpec } from "@/lib/ai/prompt-engine";
import { getImageGenerationProvider } from "@/lib/ai/registry";
import {
  type AspectRatio,
  ImageGenerationError,
  type ImageGenerationProvider,
} from "@/lib/ai/types";
import {
  buildGeneratedPath,
  createTemporarySignedUrl,
  STORAGE_BUCKETS,
  uploadPrivateObject,
} from "@/lib/supabase/storage";
import type { TemplateRow, TransformationRow } from "@/types/database";

export interface ExecuteGenerationParams {
  transformation: TransformationRow;
  template: Pick<TemplateRow, "id" | "slug" | "name" | "prompt_template" | "credit_cost">;
  referenceImage: Buffer;
  referenceMimeType: "image/jpeg" | "image/png" | "image/webp";
  referenceFileName: string;
  jobId: string;
  chargedThisAttempt: boolean;
  provider?: ImageGenerationProvider;
}

export interface ExecuteGenerationOutcome {
  ok: boolean;
  httpStatus: number;
  status: string;
  code?: string;
  message: string;
  retryable: boolean;
  transformationId: string;
  jobId: string;
  provider: string;
  model: string | null;
  creditsRemaining: number | null;
  creditsRefunded: boolean;
  generatedSignedUrl: string | null;
  originalSignedUrl: string | null;
}

export async function executeTransformationJob(
  params: ExecuteGenerationParams
): Promise<ExecuteGenerationOutcome> {
  const admin = createSupabaseAdminClient();
  const provider = params.provider ?? getImageGenerationProvider();

  const spec = getPromptTemplateSpec(params.template.slug);
  if (!spec) {
    throw new Error(`No prompt specification registered for template ${params.template.slug}`);
  }

  const builtPrompt = buildStructuredPrompt(spec, {
    aspectRatio: params.transformation.aspect_ratio as AspectRatio,
    intensity: params.transformation.intensity,
    finish: params.transformation.finish,
    customTemplatePrompt: params.template.prompt_template,
  });

  await trackServerEvent(
    ERA_EVENTS.GENERATION_STARTED,
    params.transformation.user_id,
    {
      transformationId: params.transformation.id,
      templateSlug: params.template.slug,
      provider: provider.name,
      aspectRatio: builtPrompt.aspectRatio,
    }
  );

  try {
    const result = await provider.generateTransformation({
      referenceImage: params.referenceImage,
      referenceMimeType: params.referenceMimeType,
      referenceFileName: params.referenceFileName,
      prompt: builtPrompt.prompt,
      aspectRatio: builtPrompt.aspectRatio,
      intensity: builtPrompt.intensity,
    });

    const ext =
      result.mimeType === "image/png"
        ? "png"
        : result.mimeType === "image/webp"
        ? "webp"
        : "jpg";

    const generatedPath = buildGeneratedPath(
      params.transformation.user_id,
      params.transformation.id,
      ext
    );

    await uploadPrivateObject({
      bucket: STORAGE_BUCKETS.generated,
      path: generatedPath,
      buffer: result.imageBuffer,
      contentType: result.mimeType,
      upsert: true,
    });

    await admin
      .from("transformations")
      .update({
        status: "completed",
        generated_image_path: generatedPath,
        provider: result.provider,
        model: result.model,
        credits_refunded: false,
      })
      .eq("id", params.transformation.id);

    await admin
      .from("generation_jobs")
      .update({
        status: "completed",
        error_message: null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", params.jobId);

    // Qualify referral if this user was referred and completed their first transformation
    await admin.rpc("qualify_referral_reward", {
      p_referred_user_id: params.transformation.user_id,
      p_qualifying_transformation_id: params.transformation.id,
      p_reward_credits: getReferralRewardCredits(),
    });

    await trackServerEvent(
      ERA_EVENTS.GENERATION_COMPLETED,
      params.transformation.user_id,
      {
        transformationId: params.transformation.id,
        templateSlug: params.template.slug,
        provider: result.provider,
        model: result.model,
      }
    );

    const [generatedSignedUrl, originalSignedUrl, profileRes] =
      await Promise.all([
        createTemporarySignedUrl({
          bucket: STORAGE_BUCKETS.generated,
          path: generatedPath,
          expiresInSeconds: 3600,
        }),
        createTemporarySignedUrl({
          bucket: STORAGE_BUCKETS.originals,
          path: params.transformation.original_image_path,
          expiresInSeconds: 1800,
        }),
        admin
          .from("profiles")
          .select("credits")
          .eq("id", params.transformation.user_id)
          .single(),
      ]);

    return {
      ok: true,
      httpStatus: 201,
      status: "completed",
      message: `${params.template.name} transformation completed.`,
      retryable: false,
      transformationId: params.transformation.id,
      jobId: params.jobId,
      provider: result.provider,
      model: result.model,
      creditsRemaining: profileRes.data?.credits ?? null,
      creditsRefunded: false,
      generatedSignedUrl,
      originalSignedUrl,
    };
  } catch (err) {
    const providerErr =
      err instanceof ImageGenerationError
        ? err
        : new ImageGenerationError({
            code: "PROVIDER_API_ERROR",
            message:
              err instanceof Error
                ? err.message
                : "Image generation failed unexpectedly.",
            status: 502,
            retryable: true,
            provider: provider.name,
          });

    let creditsRemaining: number | null = null;
    let creditsRefunded = params.transformation.credits_refunded;

    // Refund credits automatically if this attempt charged credits and failed
    if (
      params.chargedThisAttempt &&
      params.transformation.generation_cost > 0
    ) {
      const { data: refunded } = await admin.rpc("refund_user_credits", {
        p_user_id: params.transformation.user_id,
        p_amount: params.transformation.generation_cost,
      });
      creditsRemaining = typeof refunded === "number" ? refunded : null;
      creditsRefunded = true;
    } else {
      const { data: prof } = await admin
        .from("profiles")
        .select("credits")
        .eq("id", params.transformation.user_id)
        .single();
      creditsRemaining = prof?.credits ?? null;
    }

    await admin
      .from("transformations")
      .update({
        status: "failed",
        provider: providerErr.provider,
        credits_refunded: creditsRefunded,
      })
      .eq("id", params.transformation.id);

    await admin
      .from("generation_jobs")
      .update({
        status: "failed",
        error_message: providerErr.message.slice(0, 500),
        completed_at: new Date().toISOString(),
      })
      .eq("id", params.jobId);

    await trackServerEvent(
      ERA_EVENTS.GENERATION_FAILED,
      params.transformation.user_id,
      {
        transformationId: params.transformation.id,
        templateSlug: params.template.slug,
        code: providerErr.code,
        provider: providerErr.provider,
      }
    );

    const originalSignedUrl = await createTemporarySignedUrl({
      bucket: STORAGE_BUCKETS.originals,
      path: params.transformation.original_image_path,
      expiresInSeconds: 1800,
    });

    return {
      ok: false,
      httpStatus: providerErr.status,
      status: "failed",
      code: providerErr.code,
      message: creditsRefunded
        ? `${providerErr.message} Your ${params.transformation.generation_cost} credit(s) have been refunded.`
        : providerErr.message,
      retryable: providerErr.retryable,
      transformationId: params.transformation.id,
      jobId: params.jobId,
      provider: providerErr.provider,
      model: null,
      creditsRemaining,
      creditsRefunded,
      generatedSignedUrl: null,
      originalSignedUrl,
    };
  }
}
