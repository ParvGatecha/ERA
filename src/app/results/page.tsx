"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEra, type TransformationWithUrls } from "@/context/EraContext";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";
import { TransformationReveal } from "@/components/era/TransformationReveal";

interface PublicShareRecord {
  id: string;
  share_slug: string;
  transformation_id: string;
  publicUrl: string;
}

export default function ResultsPage() {
  const {
    user,
    authLoading,
    transformations,
    collections,
    refreshAccountData,
    showToast,
  } = useEra();

  const [sharesByTransId, setSharesByTransId] = useState<
    Record<string, PublicShareRecord>
  >({});
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [inspectedItem, setInspectedItem] =
    useState<TransformationWithUrls | null>(null);

  const defaultCollection = collections[0] ?? null;

  const savedTransformationIds = useMemo(() => {
    const ids = new Set<string>();
    collections.forEach((col) => {
      col.items.forEach((item) => ids.add(item.transformation_id));
    });
    return ids;
  }, [collections]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/shares", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { shares: [] }))
      .then((data: { shares?: PublicShareRecord[] }) => {
        const map: Record<string, PublicShareRecord> = {};
        for (const s of data.shares ?? []) {
          map[s.transformation_id] = s;
        }
        setSharesByTransId(map);
      })
      .catch(() => undefined);
  }, [user]);

  const handleSignedAction = async (
    item: TransformationWithUrls,
    intent: "download" | "share"
  ) => {
    const kind = item.generated_image_path ? "generated" : "original";
    const res = await fetch(
      `/api/transformations/${item.id}/signed-url?kind=${kind}&intent=${intent}`
    );
    const data = (await res.json()) as { signedUrl?: string; error?: string };

    if (!res.ok || !data.signedUrl) {
      showToast(data.error || "Unable to mint signed URL");
      return;
    }

    if (intent === "download") {
      trackClientEvent(ERA_EVENTS.RESULT_DOWNLOADED, {
        transformationId: item.id,
        templateSlug: item.template_slug,
      });
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      showToast("Temporary download URL opened");
      return;
    }

    trackClientEvent(ERA_EVENTS.RESULT_SHARED, {
      transformationId: item.id,
      channel: "private_signed_url",
    });
    await navigator.clipboard.writeText(data.signedUrl).catch(() => undefined);
    showToast("15-minute signed link copied");
  };

  const handleCreatePublicShare = async (transformationId: string) => {
    setSharingId(transformationId);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transformationId }),
      });
      const data = (await res.json()) as {
        share?: PublicShareRecord;
        publicUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.share || !data.publicUrl) {
        showToast(data.error || "Only completed transformations can be shared");
        return;
      }

      const record: PublicShareRecord = {
        ...data.share,
        publicUrl: data.publicUrl,
      };
      setSharesByTransId((prev) => ({ ...prev, [transformationId]: record }));
      await navigator.clipboard.writeText(data.publicUrl).catch(() => undefined);
      showToast("Public share page created & copied");
    } finally {
      setSharingId(null);
    }
  };

  const handleRevokePublicShare = async (
    transformationId: string,
    shareSlug: string
  ) => {
    const res = await fetch(`/api/shares/${shareSlug}`, { method: "DELETE" });
    if (res.ok) {
      setSharesByTransId((prev) => {
        const next = { ...prev };
        delete next[transformationId];
        return next;
      });
      showToast("Public share link revoked");
    }
  };

  const handleToggleCollection = async (transformationId: string) => {
    if (!defaultCollection) {
      showToast("No collection found for this account");
      return;
    }

    const exists = savedTransformationIds.has(transformationId);
    const res = await fetch("/api/collections/items", {
      method: exists ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        collectionId: defaultCollection.id,
        transformationId,
      }),
    });

    if (res.ok) {
      await refreshAccountData();
      showToast(exists ? "Removed from collection" : "Saved to collection");
    } else {
      showToast("Unable to update collection");
    }
  };

  const handleDeleteUserTransformation = async (id: string) => {
    const res = await fetch(`/api/transformations/${id}?scope=all`, {
      method: "DELETE",
    });
    if (res.ok) {
      await refreshAccountData();
      showToast("Transformation and private files deleted");
    } else {
      showToast("Failed to delete transformation");
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <SectionEyebrow>Results Gallery</SectionEyebrow>
            <h1 className="mt-4 font-editorial text-5xl sm:text-7xl">
              Your visual editions.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9c9aa6] sm:text-base">
              Private results are protected via Row Level Security and temporary
              signed URLs. Optionally publish any completed transformation to a
              viral public share page—your original photo is never exposed.
            </p>
          </div>

          <Link
            href="/create"
            className="inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Create New ERA
          </Link>
        </div>

        {authLoading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[26px] border border-white/10 bg-[#141418] p-4"
              >
                <div className="aspect-[3/4] animate-pulse rounded-[18px] bg-white/[0.06]" />
                <div className="mt-4 h-4 w-1/2 animate-pulse rounded-full bg-white/[0.06]" />
                <div className="mt-2 h-3 w-1/3 animate-pulse rounded-full bg-white/[0.04]" />
              </div>
            ))}
          </div>
        ) : !user ? (
          <div className="mt-12 rounded-[28px] border border-white/10 bg-[#141418] p-12 text-center">
            <p className="font-editorial text-3xl">
              Sign in to view your transformation gallery
            </p>
            <p className="mt-2 text-sm text-[#9c9aa6]">
              Your generated portraits and private uploads are accessible only
              to your authenticated account.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?next=/results"
                className="whitespace-nowrap rounded-full bg-[#e5c99b] px-6 py-2.5 text-xs font-semibold text-[#0b0b0d]"
              >
                Sign in
              </Link>
              <Link
                href="/explore"
                className="whitespace-nowrap rounded-full border border-white/15 px-6 py-2.5 text-xs font-medium text-[#f6f4ef]"
              >
                Explore 10 Templates
              </Link>
            </div>
          </div>
        ) : transformations.length === 0 ? (
          <div className="mt-12 rounded-[28px] border border-white/10 bg-[#141418] p-12 text-center">
            <p className="font-editorial text-3xl">No transformations yet</p>
            <p className="mt-2 text-sm text-[#9c9aa6]">
              Upload a portrait in Create Studio to generate your first ERA.
            </p>
            <Link
              href="/create"
              className="mt-5 inline-flex rounded-full bg-[#e5c99b] px-6 py-2.5 text-xs font-semibold text-[#0b0b0d]"
            >
              Open Create Studio
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {transformations.map((item) => {
              const imgUrl =
                item.generated_signed_url || item.original_signed_url;
              const saved = savedTransformationIds.has(item.id);
              const publicShare = sharesByTransId[item.id];

              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#141418]"
                >
                  <div
                    onClick={() =>
                      item.generated_signed_url ? setInspectedItem(item) : null
                    }
                    className={`relative aspect-[3/4] overflow-hidden bg-[#0e0e12] ${
                      item.generated_signed_url ? "cursor-pointer" : ""
                    }`}
                  >
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={item.template_name}
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />
                    <span className="absolute top-3.5 left-3.5 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white">
                      {item.generated_signed_url
                        ? "Generated"
                        : `Status · ${item.status}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleCollection(item.id)}
                      aria-label="Save to collection"
                      className={`absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${
                        saved
                          ? "border-[#e5c99b] bg-[#e5c99b] text-[#0b0b0d]"
                          : "border-white/20 bg-black/50 text-white"
                      }`}
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={saved ? "currentColor" : "none"}
                      />
                    </button>
                    <div className="absolute inset-x-4 bottom-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#e5c99b]">
                        {item.aspect_ratio} · {item.finish}
                      </p>
                      <h2 className="mt-1 font-editorial text-3xl text-[#f6f4ef]">
                        {item.template_name}
                      </h2>
                    </div>
                  </div>

                  <div className="space-y-2 p-4">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSignedAction(item, "download")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f6f4ef] px-3 py-2 text-xs font-semibold text-[#0b0b0d]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSignedAction(item, "share")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-[#f6f4ef]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Signed Link
                      </button>
                      <Link
                        href={`/create?style=${item.template_slug ?? "cinematic"}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/12 px-3 py-2 text-xs font-medium text-[#d6d3de]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Regenerate
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteUserTransformation(item.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-400/30 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>

                    {item.generated_signed_url ? (
                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#f6f4ef] hover:bg-white/10"
                      >
                        Story · Compare · Friend Challenge
                      </button>
                    ) : null}

                    {/* Opt-in Public Share Controls */}
                    {item.status === "completed" && item.generated_image_path ? (
                      publicShare ? (
                        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e5c99b]/35 bg-[#e5c99b]/10 px-3 py-2 text-[11px]">
                          <Link
                            href={`/share/${publicShare.share_slug}`}
                            className="inline-flex items-center gap-1 font-medium text-[#e5c99b] hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Public Share Page
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              handleRevokePublicShare(
                                item.id,
                                publicShare.share_slug
                              )
                            }
                            className="text-rose-200 hover:underline"
                          >
                            Revoke
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={sharingId === item.id}
                          onClick={() => handleCreatePublicShare(item.id)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#e5c99b]/40 bg-[#e5c99b]/10 px-3 py-2 text-xs font-medium text-[#e5c99b] hover:bg-[#e5c99b]/20"
                        >
                          {sharingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Globe className="h-3.5 w-3.5" />
                          )}
                          Create Public Share Page
                        </button>
                      )
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Reveal & Story Export Lightbox */}
      <AnimatePresence>
        {inspectedItem && inspectedItem.generated_signed_url ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectedItem(null)}
            className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-4 backdrop-blur-md sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative mx-auto my-6 max-w-5xl rounded-[32px] border border-white/15 bg-[#141418] p-5 sm:p-8"
            >
              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                aria-label="Close reveal view"
                className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>

              <TransformationReveal
                transformationId={inspectedItem.id}
                originalUrl={inspectedItem.original_signed_url}
                generatedUrl={inspectedItem.generated_signed_url}
                templateSlug={inspectedItem.template_slug ?? "cinematic"}
                templateName={inspectedItem.template_name}
                aspectRatio={inspectedItem.aspect_ratio}
                finish={inspectedItem.finish}
                initialPublicShareUrl={
                  sharesByTransId[inspectedItem.id]?.publicUrl ?? null
                }
                onShowToast={showToast}
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
