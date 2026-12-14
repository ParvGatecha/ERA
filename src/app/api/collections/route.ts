import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  createTemporarySignedUrl,
  STORAGE_BUCKETS,
} from "@/lib/supabase/storage";

const CreateCollectionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Collection name is required.")
    .max(50, "Collection name cannot exceed 50 characters."),
  isPremium: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `collections:get:${user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    const { data: collections, error } = await supabase
      .from("saved_collections")
      .select("id, user_id, name, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) {
      throw new ApiError(500, "COLLECTIONS_QUERY_FAILED", error.message);
    }

    const collectionIds = (collections ?? []).map((c) => c.id);
    const { data: items } =
      collectionIds.length > 0
        ? await supabase
            .from("collection_items")
            .select("id, collection_id, transformation_id, created_at")
            .in("collection_id", collectionIds)
        : { data: [] };

    const transformationIds = Array.from(
      new Set((items ?? []).map((item) => item.transformation_id))
    );

    const { data: transformations } =
      transformationIds.length > 0
        ? await supabase
            .from("transformations")
            .select("id, template_id, original_image_path, generated_image_path, status, created_at")
            .in("id", transformationIds)
            .eq("user_id", user.id)
        : { data: [] };

    const transformationMap = new Map(
      await Promise.all(
        (transformations ?? []).map(async (t) => {
          const generatedSignedUrl = await createTemporarySignedUrl({
            bucket: STORAGE_BUCKETS.generated,
            path: t.generated_image_path,
            expiresInSeconds: 1800,
          });
          const originalSignedUrl = await createTemporarySignedUrl({
            bucket: STORAGE_BUCKETS.originals,
            path: t.original_image_path,
            expiresInSeconds: 1800,
          });
          return [
            t.id,
            {
              ...t,
              generated_signed_url: generatedSignedUrl,
              original_signed_url: originalSignedUrl,
            },
          ] as const;
        })
      )
    );

    const enriched = (collections ?? []).map((collection) => {
      const colItems = (items ?? [])
        .filter((i) => i.collection_id === collection.id)
        .map((i) => ({
          ...i,
          transformation: transformationMap.get(i.transformation_id) ?? null,
        }));
      return {
        ...collection,
        items: colItems,
      };
    });

    return NextResponse.json({ collections: enriched }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `collections:post:${user.id}`,
      limit: 20,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = CreateCollectionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid collection name."
      );
    }

    if (parsed.data.isPremium) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("subscription_plan")
        .eq("id", user.id)
        .single();
      if (
        prof?.subscription_plan !== "era_plus" &&
        prof?.subscription_plan !== "premium"
      ) {
        throw new ApiError(
          403,
          "PREMIUM_COLLECTION_REQUIRED",
          "Premium collections require Premium or ERA Plus."
        );
      }
    }

    const { data, error } = await supabase
      .from("saved_collections")
      .insert({
        user_id: user.id,
        name: parsed.data.name,
        is_premium: parsed.data.isPremium,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ApiError(
          409,
          "DUPLICATE_COLLECTION",
          "You already have a collection with that name."
        );
      }
      throw new ApiError(500, "COLLECTION_CREATE_FAILED", error.message);
    }

    return NextResponse.json(
      { collection: data },
      { status: 201, headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
