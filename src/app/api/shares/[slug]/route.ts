import { NextResponse } from "next/server";
import { hasSupabaseAdminConfig } from "@/lib/env";
import { requireAuthenticatedUser } from "@/lib/security/auth";
import { ApiError, errorResponse } from "@/lib/security/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const PUBLIC_SHARES_BUCKET = "era-public-shares";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    if (!hasSupabaseAdminConfig()) {
      throw new ApiError(
        503,
        "SUPABASE_NOT_CONFIGURED",
        "Supabase credentials are not configured."
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: share, error } = await admin
      .from("public_shares")
      .select(
        "id, share_slug, template_id, public_image_path, is_active, view_count, created_at, user_id"
      )
      .eq("share_slug", slug)
      .eq("is_active", true)
      .single();

    if (error || !share) {
      throw new ApiError(404, "SHARE_NOT_FOUND", "Public share link not found.");
    }

    const [{ data: template }, { data: creator }] = await Promise.all([
      admin
        .from("templates")
        .select("slug, name, category, description")
        .eq("id", share.template_id)
        .single(),
      admin
        .from("profiles")
        .select("username, referral_code")
        .eq("id", share.user_id)
        .single(),
    ]);

    const { data: pub } = admin.storage
      .from(PUBLIC_SHARES_BUCKET)
      .getPublicUrl(share.public_image_path);

    await admin
      .from("public_shares")
      .update({ view_count: share.view_count + 1 })
      .eq("id", share.id);

    // Strictly return ONLY generated output & safe public metadata (no original photo or email)
    return NextResponse.json({
      share: {
        shareSlug: share.share_slug,
        publicImageUrl: pub.publicUrl,
        viewCount: share.view_count + 1,
        createdAt: share.created_at,
        template: template ?? null,
        creatorUsername: creator?.username ?? "ERA Creator",
        referralCode: creator?.referral_code ?? null,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { user, supabase } = await requireAuthenticatedUser();

    const { data: share, error } = await supabase
      .from("public_shares")
      .select("id, user_id, public_image_path")
      .eq("share_slug", slug)
      .eq("user_id", user.id)
      .single();

    if (error || !share) {
      throw new ApiError(
        404,
        "SHARE_NOT_FOUND",
        "Share link not found or access denied."
      );
    }

    const admin = createSupabaseAdminClient();
    await admin.storage
      .from(PUBLIC_SHARES_BUCKET)
      .remove([share.public_image_path])
      .catch(() => undefined);

    await admin
      .from("public_shares")
      .delete()
      .eq("id", share.id)
      .eq("user_id", user.id);

    return NextResponse.json({ revoked: true, shareSlug: slug });
  } catch (error) {
    return errorResponse(error);
  }
}
