import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const ItemMutationSchema = z.object({
  collectionId: z.string().uuid("Invalid collection ID."),
  transformationId: z.string().uuid("Invalid transformation ID."),
});

async function verifyOwnership(
  userId: string,
  collectionId: string,
  transformationId: string,
  supabase: Awaited<ReturnType<typeof requireAuthenticatedUser>>["supabase"]
) {
  const [{ data: collection }, { data: transformation }] = await Promise.all([
    supabase
      .from("saved_collections")
      .select("id")
      .eq("id", collectionId)
      .eq("user_id", userId)
      .single(),
    supabase
      .from("transformations")
      .select("id")
      .eq("id", transformationId)
      .eq("user_id", userId)
      .single(),
  ]);

  if (!collection || !transformation) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Collection or transformation not found or not owned by you."
    );
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `collection-items:post:${user.id}`,
      limit: 40,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = ItemMutationSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid item parameters."
      );
    }

    await verifyOwnership(
      user.id,
      parsed.data.collectionId,
      parsed.data.transformationId,
      supabase
    );

    const { data, error } = await supabase
      .from("collection_items")
      .insert({
        collection_id: parsed.data.collectionId,
        transformation_id: parsed.data.transformationId,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { alreadySaved: true },
          { headers: rate.headers }
        );
      }
      throw new ApiError(500, "COLLECTION_ITEM_ADD_FAILED", error.message);
    }

    return NextResponse.json(
      { item: data },
      { status: 201, headers: rate.headers }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedUser();
    const rate = enforceRateLimit({
      key: `collection-items:delete:${user.id}`,
      limit: 40,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = ItemMutationSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid item parameters."
      );
    }

    await verifyOwnership(
      user.id,
      parsed.data.collectionId,
      parsed.data.transformationId,
      supabase
    );

    const { error } = await supabase
      .from("collection_items")
      .delete()
      .eq("collection_id", parsed.data.collectionId)
      .eq("transformation_id", parsed.data.transformationId);

    if (error) {
      throw new ApiError(500, "COLLECTION_ITEM_DELETE_FAILED", error.message);
    }

    return NextResponse.json({ removed: true }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}
