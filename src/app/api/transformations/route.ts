import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { validateImageUpload } from "@/lib/security/upload";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ensureUserProfile } from "@/lib/supabase/profile";
import { getImageGenerationProvider } from "@/lib/ai/registry";
import {
  buildStructuredPrompt,
  getPromptTemplateSpec,
} from "@/lib/ai/prompt-engine";
import { TRANSFORMATIONS } from "@/data/eras";
import { executeTransformationJob } from "@/lib/ai/execute-transformation";
import {
  buildOriginalPath,
  createTemporarySignedUrl,
  deletePrivateObject,
  STORAGE_BUCKETS,
  uploadPrivateObject,
} from "@/lib/supabase/storage";

export const maxDuration = 60;

const CreateTransformationSchema = z.object({
  styleId: z.string().trim().min(1, "Transformation style is required."),
  aspectRatio: z.enum(["3:4", "4:5", "9:16", "1:1"]).default("3:4"),
  intensity: z.coerce.number().int().min(1).max(100).default(75),
  finish: z.string().trim().min(1).max(60).default("Editorial Raw"),
  permissionConfirmed: z.literal("true", {
    error:
      "You must explicitly confirm permission to upload and transform this photograph.",
  }),
  idempotencyKey: z
    .string()
    .trim()
    .min(8)
    .max(120)
    .optional(),
});

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transformations:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    const { data: rows, error } = await supabase
      .from("transformations")
      .select(
        "id, user_id, template_id, original_image_path, generated_image_path, status, generation_cost, aspect_ratio, intensity, finish, likeness_permission_confirmed, training_opt_out, idempotency_key, credit_charged, credits_refunded, image_width, image_height, provider, model, retry_count, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      throw new ApiError(500, "TRANSFORMATIONS_QUERY_FAILED", error.message);
    }

    const [{ data: templates }, { data: jobs }] = await Promise.all([
      supabase.from("templates").select("id, slug, name, category"),
      supabase
        .from("generation_jobs")
        .select("id, transformation_id, status, error_message, created_at, completed_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    const templateMap = new Map(
      (templates ?? []).map((t) => [t.id, t] as const)
    );
    const latestJobMap = new Map<
      string,
      { id: string; status: string; error_message: string | null }
    >();
    for (const j of jobs ?? []) {
      if (!latestJobMap.has(j.transformation_id)) {
        latestJobMap.set(j.transformation_id, j);
      }
    }

    const enriched = await Promise.all(
      (rows ?? []).map(async (item) => {
        const [originalSignedUrl, generatedSignedUrl] = await Promise.all([
          createTemporarySignedUrl({
            bucket: STORAGE_BUCKETS.originals,
            path: item.original_image_path,
            expiresInSeconds: 1800,
          }),
          createTemporarySignedUrl({
            bucket: STORAGE_BUCKETS.generated,
            path: item.generated_image_path,
            expiresInSeconds: 1800,
          }),
        ]);
        const tpl = templateMap.get(item.template_id);
        const job = latestJobMap.get(item.id);
        return {
          ...item,
          template_slug: tpl?.slug ?? null,
          template_name: tpl?.name ?? "Custom ERA",
          template_category: tpl?.category ?? null,
          latest_job_status: job?.status ?? null,
          latest_error_message: job?.error_message ?? null,
          original_signed_url: originalSignedUrl,
          generated_signed_url: generatedSignedUrl,
        };
      })
    );

    return NextResponse.json(
      { transformations: enriched },
      { headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `transformations:post:${user.id}`,
      limit: 10,
      windowMs: 60_000,
    });

    const formData = await request.formData();
    const rawIdempotency = formData.get("idempotencyKey");

    const parsedFields = CreateTransformationSchema.safeParse({
      styleId: String(formData.get("styleId") ?? ""),
      aspectRatio: String(formData.get("aspectRatio") ?? "3:4"),
      intensity: formData.get("intensity") ?? 75,
      finish: String(formData.get("finish") ?? "Editorial Raw"),
      permissionConfirmed: String(formData.get("permissionConfirmed") ?? ""),
      idempotencyKey:
        typeof rawIdempotency === "string" && rawIdempotency.trim()
          ? rawIdempotency.trim()
          : undefined,
    });

    if (!parsedFields.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsedFields.error.issues[0]?.message ||
          "Invalid transformation request parameters."
      );
    }

    const admin = createSupabaseAdminClient();

    // 1. Duplicate request protection via idempotency_key
    if (parsedFields.data.idempotencyKey) {
      const { data: existing } = await admin
        .from("transformations")
        .select("*")
        .eq("user_id", user.id)
        .eq("idempotency_key", parsedFields.data.idempotencyKey)
        .maybeSingle();

      if (existing) {
        if (existing.status === "completed") {
          const [generatedSignedUrl, originalSignedUrl] = await Promise.all([
            createTemporarySignedUrl({
              bucket: STORAGE_BUCKETS.generated,
              path: existing.generated_image_path,
              expiresInSeconds: 3600,
            }),
            createTemporarySignedUrl({
              bucket: STORAGE_BUCKETS.originals,
              path: existing.original_image_path,
              expiresInSeconds: 1800,
            }),
          ]);
          return NextResponse.json(
            {
              status: "completed",
              duplicatePrevented: true,
              transformationId: existing.id,
              generatedSignedUrl,
              originalSignedUrl,
              message:
                "Returned existing completed transformation without charging credits again.",
            },
            { status: 200, headers: rate.headers }
          );
        }

        if (existing.status === "pending" || existing.status === "processing") {
          return NextResponse.json(
            {
              code: "GENERATION_IN_PROGRESS",
              status: existing.status,
              duplicatePrevented: true,
              transformationId: existing.id,
              message:
                "A transformation for this request is already in progress.",
            },
            { status: 202, headers: rate.headers }
          );
        }

        if (
          existing.status === "failed" ||
          existing.status === "awaiting_provider"
        ) {
          return NextResponse.json(
            {
              code: "USE_RETRY_ENDPOINT",
              status: existing.status,
              duplicatePrevented: true,
              retryable: true,
              transformationId: existing.id,
              message:
                "This request already exists and previously failed. Use Retry to re-run it safely.",
            },
            { status: 409, headers: rate.headers }
          );
        }
      }
    }

    // 2. Validate image format (magic bytes), dimensions (>=256px), and size (<=15 MB)
    const validatedImage = await validateImageUpload(
      formData.get("photo"),
      "original"
    );

    // 3. Verify AI generation provider credentials BEFORE deducting credits
    const provider = getImageGenerationProvider();
    if (!provider.isConfigured()) {
      const hint =
        provider.getConfigurationHint?.() ??
        "Configure an AI provider in .env to enable live transformations.";
      throw new ApiError(
        503,
        "PROVIDER_NOT_CONFIGURED",
        `Image generation provider "${provider.name}" is missing API credentials. ${hint}`
      );
    }

    // 4. Retrieve selected transformation template & its configurable credit cost
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        parsedFields.data.styleId
      );
    let { data: template, error: tplError } = await admin
      .from("templates")
      .select("id, slug, name, prompt_template, credit_cost, is_active, is_exclusive")
      .eq(isUuid ? "id" : "slug", parsedFields.data.styleId)
      .eq("is_active", true)
      .single();

    if ((!template || tplError?.code === "PGRST116") && !isUuid) {
      const spec = getPromptTemplateSpec(parsedFields.data.styleId);
      const catalogItem = TRANSFORMATIONS.find(
        (t) => t.slug === parsedFields.data.styleId
      );
      if (spec) {
        const promptPreview = buildStructuredPrompt(spec).prompt;
        const { data: seededTemplate, error: seedErr } = await admin
          .from("templates")
          .upsert(
            {
              slug: spec.slug,
              name: catalogItem?.name ?? spec.name,
              description: catalogItem?.description ?? spec.visualStyle,
              category: spec.category,
              preview_image: catalogItem?.image ?? "/images/hero-cinematic.jpg",
              prompt_template: promptPreview.slice(0, 600),
              credit_cost: spec.creditCost,
              is_active: true,
              is_exclusive:
                spec.slug === "futuristic" || spec.slug === "fantasy",
            },
            { onConflict: "slug" }
          )
          .select(
            "id, slug, name, prompt_template, credit_cost, is_active, is_exclusive"
          )
          .single();

        if (!seedErr && seededTemplate) {
          template = seededTemplate;
          tplError = null;
        }
      }
    }

    if (tplError) {
      if (tplError.code === "PGRST116") {
        throw new ApiError(
          404,
          "TEMPLATE_NOT_FOUND",
          "Requested transformation template was not found or is inactive."
        );
      }
      throw new ApiError(
        500,
        "DATABASE_ERROR",
        `Supabase database error (${tplError.code || "TEMPLATES_ERROR"}): ${tplError.message}. Run the Supabase permissions SQL fix in SQL Editor.`
      );
    }

    if (!template) {
      throw new ApiError(
        404,
        "TEMPLATE_NOT_FOUND",
        "Requested transformation template was not found or is inactive."
      );
    }

    const userProfile = await ensureUserProfile(user);

    if (template.is_exclusive && userProfile.subscription_plan !== "era_plus") {
      throw new ApiError(
        403,
        "EXCLUSIVE_TEMPLATE_REQUIRED",
        `"${template.name}" is an exclusive ERA Plus template. Upgrade to ERA Plus on the Pricing page to unlock it.`
      );
    }

    // 5. Deduct credits atomically on the backend
    const { error: deductErr } = await admin.rpc("deduct_user_credits", {
      p_user_id: user.id,
      p_amount: template.credit_cost,
    });

    if (deductErr) {
      if (deductErr.message.includes("INSUFFICIENT_CREDITS")) {
        throw new ApiError(
          402,
          "INSUFFICIENT_CREDITS",
          `This template requires ${template.credit_cost} credit(s). Please top up your balance to continue.`
        );
      }
      throw new ApiError(
        500,
        "CREDIT_DEDUCTION_FAILED",
        "Failed to verify user credit balance."
      );
    }

    // 6. Store original photograph in private Supabase bucket
    const transformationId = randomUUID();
    const originalPath = buildOriginalPath(
      user.id,
      transformationId,
      validatedImage.extension
    );

    try {
      await uploadPrivateObject({
        bucket: STORAGE_BUCKETS.originals,
        path: originalPath,
        buffer: validatedImage.buffer,
        contentType: validatedImage.mimeType,
      });
    } catch (uploadErr) {
      await admin.rpc("refund_user_credits", {
        p_user_id: user.id,
        p_amount: template.credit_cost,
      });
      throw uploadErr;
    }

    // 7. Persist transformation & generation_job records
    const { data: transformation, error: insertErr } = await admin
      .from("transformations")
      .insert({
        id: transformationId,
        user_id: user.id,
        template_id: template.id,
        original_image_path: originalPath,
        generated_image_path: null,
        status: "processing",
        generation_cost: template.credit_cost,
        aspect_ratio: parsedFields.data.aspectRatio,
        intensity: parsedFields.data.intensity,
        finish: parsedFields.data.finish,
        likeness_permission_confirmed: true,
        training_opt_out: true,
        idempotency_key: parsedFields.data.idempotencyKey ?? null,
        credit_charged: true,
        credits_refunded: false,
        image_width: validatedImage.width,
        image_height: validatedImage.height,
        provider: provider.name,
      })
      .select("*")
      .single();

    if (insertErr || !transformation) {
      await deletePrivateObject(STORAGE_BUCKETS.originals, originalPath).catch(
        () => undefined
      );
      await admin.rpc("refund_user_credits", {
        p_user_id: user.id,
        p_amount: template.credit_cost,
      });
      throw new ApiError(
        500,
        "TRANSFORMATION_CREATE_FAILED",
        "Could not persist transformation record."
      );
    }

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
      await admin.rpc("refund_user_credits", {
        p_user_id: user.id,
        p_amount: template.credit_cost,
      });
      throw new ApiError(
        500,
        "JOB_CREATE_FAILED",
        "Could not initialize generation job."
      );
    }

    // 8. Execute AI transformation via provider adapter & store result
    const outcome = await executeTransformationJob({
      transformation,
      template,
      referenceImage: validatedImage.buffer,
      referenceMimeType: validatedImage.mimeType,
      referenceFileName: validatedImage.originalName || `source.${validatedImage.extension}`,
      jobId: job.id,
      chargedThisAttempt: true,
      provider,
    });

    return NextResponse.json(outcome, {
      status: outcome.httpStatus,
      headers: rate.headers,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
