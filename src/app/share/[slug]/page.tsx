import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, ShieldCheck } from "lucide-react";
import { hasSupabaseAdminConfig } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ShareCanvasActions } from "@/components/era/ShareCanvasActions";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

const PUBLIC_SHARES_BUCKET = "era-public-shares";

async function loadPublicShare(slug: string) {
  if (!hasSupabaseAdminConfig()) return null;
  const admin = createSupabaseAdminClient();

  const { data: share } = await admin
    .from("public_shares")
    .select(
      "id, share_slug, template_id, public_image_path, is_active, view_count, created_at, user_id"
    )
    .eq("share_slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!share) return null;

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

  return {
    shareSlug: share.share_slug,
    publicImageUrl: pub.publicUrl,
    viewCount: share.view_count,
    templateSlug: template?.slug ?? "cinematic",
    templateName: template?.name ?? "ERA Transformation",
    templateCategory: template?.category ?? "Editorial",
    templateDescription:
      template?.description ??
      "Discover the versions of yourself you haven't met yet.",
    creatorUsername: creator?.username ?? "ERA Creator",
    referralCode: creator?.referral_code ?? null,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadPublicShare(slug);

  if (!data) {
    return {
      title: "Shared Transformation — ERA",
    };
  }

  return {
    title: `${data.templateName} by ${data.creatorUsername} — ERA`,
    description: data.templateDescription,
    openGraph: {
      title: `${data.templateName} — ERA`,
      description: data.templateDescription,
      images: [{ url: data.publicImageUrl, width: 1024, height: 1536 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${data.templateName} — ERA`,
      description: data.templateDescription,
      images: [data.publicImageUrl],
    },
  };
}

async function PublicShareContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await loadPublicShare(slug);

  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <div className="grid items-center gap-8 rounded-[32px] border border-white/10 bg-[#141418] p-5 sm:p-8 md:grid-cols-12">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[24px] bg-[#0b0b0d] md:col-span-6">
          <img
            src={data.publicImageUrl}
            alt={`${data.templateName} created on ERA`}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
          <span className="absolute top-3.5 left-3.5 rounded-full border border-white/15 bg-black/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b] backdrop-blur-md">
            Made with ERA
          </span>
          <div className="absolute right-3.5 bottom-3.5 rounded-full border border-white/15 bg-black/65 px-3 py-1 font-editorial text-sm tracking-wide text-[#f6f4ef] backdrop-blur-md">
            ERA
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-6 md:col-span-6">
          <div>
            <SectionEyebrow>{data.templateCategory} Edition</SectionEyebrow>
            <h1 className="mt-4 font-editorial text-4xl sm:text-5xl">
              {data.templateName}
            </h1>
            <p className="mt-2 font-mono text-xs text-[#e5c99b]">
              Shared by @{data.creatorUsername}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#9c9aa6]">
              {data.templateDescription}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[#7b7885]">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                {data.viewCount} views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#e5c99b]" />
                Original photo stays private
              </span>
            </div>
          </div>

          <ShareCanvasActions
            shareSlug={data.shareSlug}
            imageUrl={data.publicImageUrl}
            templateName={data.templateName}
            templateSlug={data.templateSlug}
            referralCode={data.referralCode}
            creatorUsername={data.creatorUsername}
          />

          <div className="border-t border-white/10 pt-4 text-xs text-[#9c9aa6]">
            Want to discover your own versions?{" "}
            <Link href="/explore" className="text-[#e5c99b] hover:underline">
              Explore all 10 ERAs →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PublicSharePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <Suspense
        fallback={
          <div className="pt-20 text-center text-sm text-[#9c9aa6]">
            Loading shared transformation...
          </div>
        }
      >
        <PublicShareContent params={params} />
      </Suspense>
    </div>
  );
}
