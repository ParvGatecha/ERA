"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Columns2,
  Download,
  Flame,
  Globe,
  Camera,
  Loader2,
  MessageCircle,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { TRANSFORMATIONS } from "@/data/eras";
import { useEra } from "@/context/EraContext";
import {
  renderEraExportCard,
  shareOrDownloadEraCard,
} from "@/lib/export/story-card";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { BeforeAfterSlider } from "@/components/era/BeforeAfterSlider";
import { FriendChallengeCard } from "@/components/era/FriendChallengeCard";

interface TransformationRevealProps {
  transformationId?: string;
  originalUrl: string | null;
  generatedUrl: string;
  templateSlug: string;
  templateName: string;
  aspectRatio: string;
  finish: string;
  provider?: string;
  challengerName?: string | null;
  initialPublicShareUrl?: string | null;
  onTryAnother?: () => void;
  onShowToast?: (message: string) => void;
}

export function TransformationReveal({
  transformationId,
  originalUrl,
  generatedUrl,
  templateSlug,
  templateName,
  aspectRatio,
  finish,
  provider,
  challengerName = null,
  initialPublicShareUrl = null,
  onTryAnother,
  onShowToast,
}: TransformationRevealProps) {
  const { profile } = useEra();
  const [viewMode, setViewMode] = useState<"reveal" | "compare">("reveal");
  const [exporting, setExporting] = useState<
    "instagram" | "story" | "square" | "comparison" | null
  >(null);
  const [publishingShare, setPublishingShare] = useState(false);
  const [publicShareUrl, setPublicShareUrl] = useState<string | null>(
    initialPublicShareUrl
  );

  const related = TRANSFORMATIONS.filter((t) => t.slug !== templateSlug).slice(
    0,
    3
  );

  const ensurePublicShare = async (): Promise<string | null> => {
    if (publicShareUrl) return publicShareUrl;
    if (!transformationId) return null;

    setPublishingShare(true);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transformationId }),
      });
      const data = (await res.json()) as {
        publicUrl?: string;
        error?: string;
      };
      if (res.ok && data.publicUrl) {
        setPublicShareUrl(data.publicUrl);
        return data.publicUrl;
      }
      onShowToast?.(data.error || "Unable to create public share link");
      return null;
    } finally {
      setPublishingShare(false);
    }
  };

  const handleInstagramStoryShare = async (isChallenge = false) => {
    setExporting("instagram");
    try {
      const shareUrl = await ensurePublicShare();
      const result = await shareOrDownloadEraCard({
        transformedImageUrl: generatedUrl,
        originalImageUrl: isChallenge ? null : originalUrl,
        templateName,
        aspectLabel: `${aspectRatio} · ${finish}`,
        format: "story",
        includeOriginalInset: !isChallenge && Boolean(originalUrl),
        referralCode: profile?.referral_code ?? null,
        challengerName: profile?.username ?? null,
        isChallenge,
        filename: isChallenge
          ? `era-${templateSlug}-challenge-story.jpg`
          : `era-${templateSlug}-story.jpg`,
        preferNativeFileShare: true,
        shareUrl,
      });

      trackClientEvent(ERA_EVENTS.STORY_SHARED, {
        transformationId,
        templateSlug,
        isChallenge,
        method: result.method,
      });

      onShowToast?.(
        result.method === "native-file-share"
          ? "Story ready in share sheet — choose Instagram Stories!"
          : result.captionCopied
          ? "Story (9:16) downloaded & Story caption copied!"
          : "Instagram Story card downloaded"
      );
    } catch {
      onShowToast?.("Export failed — try opening the full image");
    } finally {
      setExporting(null);
    }
  };

  const handleExport = async (format: "story" | "square" | "comparison") => {
    setExporting(format);
    try {
      const blob = await renderEraExportCard({
        transformedImageUrl: generatedUrl,
        originalImageUrl: originalUrl,
        templateName,
        aspectLabel: `${aspectRatio} · ${finish}`,
        format,
        includeOriginalInset:
          (format === "story" || format === "comparison") &&
          Boolean(originalUrl),
        referralCode: profile?.referral_code ?? null,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `era-${templateSlug}-${format}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      trackClientEvent(ERA_EVENTS.RESULT_DOWNLOADED, {
        transformationId,
        templateSlug,
        format,
      });
      onShowToast?.(
        format === "comparison"
          ? "Before & After Comparison Story downloaded"
          : format === "story"
          ? "Instagram Story card downloaded"
          : "Square export downloaded"
      );
    } catch {
      onShowToast?.("Export failed — try opening the full image");
    } finally {
      setExporting(null);
    }
  };

  const handlePublishAndShare = async (channel: "native" | "whatsapp") => {
    const targetUrl = await ensurePublicShare();
    if (!targetUrl) return;

    trackClientEvent(ERA_EVENTS.RESULT_SHARED, {
      transformationId,
      templateSlug,
      channel,
    });

    if (channel === "whatsapp") {
      const text = `My ${templateName} transformation on ERA — try yours: ${targetUrl}`;
      window.open(
        `https://wa.me/?text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${templateName} — ERA`,
          text: `Meet my ${templateName} ERA.`,
          url: targetUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await navigator.clipboard.writeText(targetUrl).catch(() => undefined);
    onShowToast?.("Public share link copied");
  };

  return (
    <div className="space-y-8">
      {challengerName ? (
        <div className="flex flex-col justify-between gap-3 rounded-[22px] border border-[#e5c99b]/45 bg-[#e5c99b]/12 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-[#e5c99b]" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
                Challenge Complete
              </p>
              <p className="mt-0.5 text-sm text-[#f6f4ef]">
                You answered{" "}
                <strong>@{challengerName.replace(/^@+/, "")}</strong>&apos;s{" "}
                {templateName} dare. Send your result back to the group!
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={publishingShare}
            onClick={() => handlePublishAndShare("whatsapp")}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#e5c99b] px-4 py-2 text-xs font-semibold text-[#0b0b0d] hover:bg-[#edd7b2]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Send Reply via WhatsApp
          </button>
        </div>
      ) : null}
      {/* Main Reveal Stage */}
      <div className="grid items-start gap-8 md:grid-cols-12">
        {/* Left: Result Card / Compare Slider */}
        <div className="md:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
              {viewMode === "reveal" ? "Result Edition" : "Before / After"}
            </span>
            {originalUrl ? (
              <div className="inline-flex rounded-full border border-white/12 bg-[#0e0e12] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setViewMode("reveal")}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    viewMode === "reveal"
                      ? "bg-[#f6f4ef] text-[#0b0b0d]"
                      : "text-[#9c9aa6]"
                  }`}
                >
                  Result Card
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("compare")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition ${
                    viewMode === "compare"
                      ? "bg-[#e5c99b] text-[#0b0b0d]"
                      : "text-[#9c9aa6]"
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Compare
                </button>
              </div>
            ) : null}
          </div>

          {viewMode === "compare" && originalUrl ? (
            <BeforeAfterSlider
              beforeImage={originalUrl}
              afterImage={generatedUrl}
              afterLabel={templateName}
              title={templateName}
              note="Drag across the frame to compare your original photograph with the transformed edition."
            />
          ) : (
            <motion.div
              initial={{ opacity: 0, clipPath: "inset(14% 0% 14% 0%)", scale: 1.03 }}
              animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-[28px] border border-white/15 bg-[#0b0b0d] p-3 shadow-[0_28px_70px_rgba(0,0,0,0.6)]"
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-[20px]">
                <img
                  src={generatedUrl}
                  alt={templateName}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />

                <div className="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3 py-1 backdrop-blur-md">
                  <span className="font-editorial text-sm text-[#f6f4ef]">
                    ERA
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#e5c99b]">
                    {aspectRatio}
                  </span>
                </div>

                {originalUrl ? (
                  <div className="absolute top-3.5 right-3.5 h-16 w-12 overflow-hidden rounded-xl border border-white/40 bg-black shadow-lg">
                    <img
                      src={originalUrl}
                      alt="Original input"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="absolute inset-x-4 bottom-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
                    {finish}
                  </p>
                  <p className="mt-0.5 font-editorial text-3xl text-[#f6f4ef]">
                    {templateName}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Right: Editorial Details & Viral Share Suite */}
        <div className="flex flex-col justify-between space-y-6 rounded-[26px] border border-white/10 bg-[#0e0e12] p-6 md:col-span-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3 w-3" />
              Developed{provider ? ` · ${provider}` : ""}
            </span>

            <h3 className="mt-4 font-editorial text-4xl text-[#f6f4ef]">
              {templateName}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#9c9aa6]">
              Your transformed portrait is saved privately in your ERA studio.
              Export an Instagram Story card or create an opt-in public share
              page without exposing your original photo.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={exporting !== null || publishingShare}
              onClick={() => handleInstagramStoryShare(false)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3.5 text-sm font-semibold text-[#0b0b0d] shadow-[0_12px_32px_rgba(229,201,155,0.22)] transition hover:bg-[#edd7b2] active:scale-[0.99] disabled:opacity-60"
            >
              {exporting === "instagram" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              Share to Instagram Stories (Watermarked 9:16)
            </button>

            {originalUrl ? (
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => handleExport("comparison")}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#e5c99b]/40 bg-[#e5c99b]/10 px-5 py-2.5 text-xs font-semibold text-[#e5c99b] transition hover:bg-[#e5c99b]/20 disabled:opacity-60"
              >
                {exporting === "comparison" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Columns2 className="h-3.5 w-3.5" />
                )}
                Download Before &amp; After Story Card (9:16)
              </button>
            ) : null}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => handleExport("story")}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/10"
              >
                {exporting === "story" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                IG Story (9:16)
              </button>

              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => handleExport("square")}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/10"
              >
                {exporting === "square" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Square (1:1)
              </button>

              <a
                href={generatedUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={`era-${templateSlug}.jpg`}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                Raw Image
              </a>

              <button
                type="button"
                disabled={publishingShare}
                onClick={() => handlePublishAndShare("native")}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/10"
              >
                {publishingShare ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
                Public Share Link
              </button>
            </div>

            {publicShareUrl ? (
              <Link
                href={publicShareUrl}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#e5c99b]/35 bg-[#e5c99b]/10 px-4 py-2 text-xs text-[#e5c99b] hover:underline"
              >
                <Globe className="h-3.5 w-3.5" />
                Open Public Share Page →
              </Link>
            ) : null}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {onTryAnother ? (
                <button
                  type="button"
                  onClick={onTryAnother}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
                >
                  Try another style
                </button>
              ) : null}
              <Link
                href="/results"
                className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
              >
                View all results
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Friend Challenge Viral Loop */}
      <FriendChallengeCard
        variant="create"
        templateName={templateName}
        templateSlug={templateSlug}
        transformationId={transformationId}
        challengerName={profile?.username ?? null}
        referralCode={profile?.referral_code ?? null}
        onEnsurePublicShare={ensurePublicShare}
        onChallengeStoryShare={() => handleInstagramStoryShare(true)}
        onShowToast={onShowToast}
      />

      {/* Related Transformations */}
      <div className="border-t border-white/10 pt-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
              Continue Exploring
            </p>
            <h4 className="mt-1 font-editorial text-2xl sm:text-3xl">
              Try a complementary ERA next
            </h4>
          </div>
          <Link
            href="/explore"
            className="text-xs font-medium text-[#d6d3de] hover:text-[#e5c99b]"
          >
            All {TRANSFORMATIONS.length} styles →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {related.map((item) => (
            <Link
              key={item.id}
              href={`/create?style=${item.slug}`}
              className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#0e0e12] p-2.5 transition hover:border-[#e5c99b]/40"
            >
              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="64px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#e5c99b]">
                  {item.category}
                </p>
                <p className="truncate font-editorial text-xl text-[#f6f4ef]">
                  {item.name}
                </p>
                <p className="truncate text-xs text-[#9c9aa6]">{item.tagline}</p>
              </div>
              <ArrowUpRight className="mr-2 h-4 w-4 shrink-0 text-[#7b7885] transition group-hover:text-[#e5c99b]" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
