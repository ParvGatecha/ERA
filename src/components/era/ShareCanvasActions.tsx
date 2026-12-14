"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Download,
  Camera,
  Loader2,
  MessageCircle,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { TRANSFORMATIONS } from "@/data/eras";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import {
  renderEraExportCard,
  shareOrDownloadEraCard,
} from "@/lib/export/story-card";
import { buildRecreateHref } from "@/lib/viral/challenge";
import { BeforeAfterSlider } from "@/components/era/BeforeAfterSlider";
import { FriendChallengeCard } from "@/components/era/FriendChallengeCard";

interface ShareCanvasActionsProps {
  shareSlug: string;
  imageUrl: string;
  templateName: string;
  templateSlug: string;
  referralCode: string | null;
  creatorUsername?: string | null;
  initialChallenge?: boolean;
  initialChallenger?: string | null;
}

export function ShareCanvasActions({
  shareSlug,
  imageUrl,
  templateName,
  templateSlug,
  referralCode,
  creatorUsername = null,
  initialChallenge = false,
  initialChallenger = null,
}: ShareCanvasActionsProps) {
  const [exporting, setExporting] = useState<
    "instagram" | "story" | "square" | null
  >(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showStyleDemoCompare, setShowStyleDemoCompare] = useState(false);

  const effectiveChallenger = initialChallenger ?? creatorUsername;
  const recreateHref = buildRecreateHref({
    templateSlug,
    referralCode,
    challengerName: effectiveChallenger,
    shareSlug,
    isChallenge: initialChallenge,
  });

  const demoStyle = useMemo(
    () =>
      TRANSFORMATIONS.find((t) => t.slug === templateSlug) ?? TRANSFORMATIONS[0],
    [templateSlug]
  );

  const handleInstagramStoryShare = async () => {
    setExporting("instagram");
    setStatusMsg(null);
    try {
      const shareUrl =
        typeof window !== "undefined" ? window.location.href : null;
      // Privacy invariant: NEVER expose original photo on public share exports
      const result = await shareOrDownloadEraCard({
        transformedImageUrl: imageUrl,
        templateName,
        aspectLabel: initialChallenge ? "CHALLENGE · 9:16" : "STORY 9:16",
        format: "story",
        includeOriginalInset: false,
        referralCode,
        challengerName: effectiveChallenger,
        isChallenge: initialChallenge,
        filename: `era-${templateSlug}-story.jpg`,
        preferNativeFileShare: true,
        shareUrl,
      });

      trackClientEvent(ERA_EVENTS.STORY_SHARED, {
        shareSlug,
        templateSlug,
        method: result.method,
      });

      setStatusMsg(
        result.method === "native-file-share"
          ? "Story card ready in your share sheet — pick Instagram Stories!"
          : result.captionCopied
          ? "Story (1080×1920) downloaded & Story caption copied!"
          : "Story (1080×1920) downloaded — post to Instagram Stories!"
      );
    } catch {
      setStatusMsg("Unable to prepare Instagram Story card in this browser.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadFormat = async (format: "story" | "square") => {
    setExporting(format);
    setStatusMsg(null);
    try {
      // Strictly never include original photo inset on public share pages
      const blob = await renderEraExportCard({
        transformedImageUrl: imageUrl,
        templateName,
        aspectLabel: format === "story" ? "STORY 9:16" : "SQUARE 1:1",
        format,
        includeOriginalInset: false,
        referralCode,
        challengerName: effectiveChallenger,
        isChallenge: initialChallenge,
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
        shareSlug,
        format,
        templateSlug,
      });
      setStatusMsg(
        format === "story"
          ? "Instagram Story (1080×1920) with ERA watermark downloaded"
          : "Square (1080×1080) with ERA watermark downloaded"
      );
    } catch {
      setStatusMsg("Unable to export image in this browser.");
    } finally {
      setExporting(null);
    }
  };

  const handleNativeShare = async () => {
    const shareUrl = window.location.href;
    trackClientEvent(ERA_EVENTS.RESULT_SHARED, {
      shareSlug,
      channel: "native",
    });

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${templateName} — ERA`,
          text: `Check out this ${templateName} transformation on ERA.`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }

    await navigator.clipboard.writeText(shareUrl).catch(() => undefined);
    setStatusMsg("Share link copied to clipboard");
  };

  const handleWhatsAppShare = () => {
    trackClientEvent(ERA_EVENTS.RESULT_SHARED, {
      shareSlug,
      channel: "whatsapp",
    });
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : "";
    const text = `Meet this ${templateName} ERA — try your own transformation here: ${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <Link
          href={recreateHref}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3.5 text-sm font-semibold text-[#0b0b0d] shadow-[0_12px_30px_rgba(229,201,155,0.22)] transition hover:bg-[#edd7b2] active:scale-[0.99]"
        >
          <Sparkles className="h-4 w-4" />
          Create Yours — Try This Style
        </Link>
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.18em] text-[#9c9aa6]">
          Create yours. Challenge your friends.
        </p>

        <button
          type="button"
          disabled={exporting !== null}
          onClick={handleInstagramStoryShare}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-[#e5c99b]/45 bg-[#e5c99b]/12 px-5 py-3 text-xs font-semibold text-[#e5c99b] transition hover:bg-[#e5c99b]/20 active:scale-[0.99] disabled:opacity-50"
        >
          {exporting === "instagram" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
          Share to Instagram Stories (Watermarked 9:16)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={exporting !== null}
          onClick={() => handleDownloadFormat("story")}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-50"
        >
          {exporting === "story" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          Download 9:16
        </button>

        <button
          type="button"
          disabled={exporting !== null}
          onClick={() => handleDownloadFormat("square")}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-50"
        >
          {exporting === "square" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          Square (1:1)
        </button>

        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 active:scale-[0.98]"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </button>

        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] transition hover:bg-white/10 active:scale-[0.98]"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share Link
        </button>
      </div>

      {statusMsg ? (
        <p className="text-center font-mono text-[11px] text-[#e5c99b]">
          {statusMsg}
        </p>
      ) : null}

      {/* Privacy-safe Before / After style preview toggle (never exposes creator selfie) */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowStyleDemoCompare((v) => !v)}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-[#0e0e12] px-4 py-2 text-xs text-[#d6d3de] transition hover:border-[#e5c99b]/40 hover:text-[#f6f4ef]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#e5c99b]" />
          {showStyleDemoCompare
            ? "Hide Before / After Style Demo"
            : `Preview ${templateName} Before / After Shift`}
        </button>

        {showStyleDemoCompare ? (
          <div className="mt-3">
            <BeforeAfterSlider
              beforeImage="/images/hero-original.jpg"
              afterImage={demoStyle.image}
              beforeLabel="Demo Original"
              afterLabel={demoStyle.name}
              title={`How ${demoStyle.name} transforms a portrait`}
              note="Sample ERA reference comparison — the creator's personal upload stays strictly private."
            />
          </div>
        ) : null}
      </div>

      {/* Friend Challenge Card (reads ?challenge=1 & ?challenger= inside Suspense) */}
      <Suspense
        fallback={
          <FriendChallengeCard
            variant="accept"
            templateName={templateName}
            templateSlug={templateSlug}
            shareSlug={shareSlug}
            challengerName={effectiveChallenger}
            referralCode={referralCode}
            highlighted={initialChallenge}
          />
        }
      >
        <ChallengeAcceptSection
          templateName={templateName}
          templateSlug={templateSlug}
          shareSlug={shareSlug}
          creatorUsername={creatorUsername}
          referralCode={referralCode}
          initialChallenge={initialChallenge}
          initialChallenger={initialChallenger}
        />
      </Suspense>
    </div>
  );
}

function ChallengeAcceptSection({
  templateName,
  templateSlug,
  shareSlug,
  creatorUsername,
  referralCode,
  initialChallenge,
  initialChallenger,
}: {
  templateName: string;
  templateSlug: string;
  shareSlug: string;
  creatorUsername: string | null;
  referralCode: string | null;
  initialChallenge: boolean;
  initialChallenger: string | null;
}) {
  const searchParams = useSearchParams();
  const isChallenge =
    initialChallenge || searchParams.get("challenge") === "1";
  const challenger =
    searchParams.get("challenger") || initialChallenger || creatorUsername;

  return (
    <FriendChallengeCard
      variant="accept"
      templateName={templateName}
      templateSlug={templateSlug}
      shareSlug={shareSlug}
      challengerName={challenger}
      referralCode={referralCode}
      highlighted={isChallenge}
    />
  );
}
