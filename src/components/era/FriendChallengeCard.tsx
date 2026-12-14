"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Flame,
  Camera,
  Loader2,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import {
  buildChallengeShareMessage,
  buildChallengeShareUrl,
  buildRecreateHref,
} from "@/lib/viral/challenge";

interface FriendChallengeCardProps {
  variant: "create" | "accept";
  templateName: string;
  templateSlug: string;
  shareSlug?: string | null;
  transformationId?: string | null;
  challengerName?: string | null;
  referralCode?: string | null;
  rewardCredits?: number;
  highlighted?: boolean;
  onEnsurePublicShare?: () => Promise<string | null>;
  onChallengeStoryShare?: () => Promise<void>;
  onShowToast?: (message: string) => void;
}

export function FriendChallengeCard({
  variant,
  templateName,
  templateSlug,
  shareSlug,
  transformationId,
  challengerName,
  referralCode,
  rewardCredits = 2,
  highlighted = false,
  onEnsurePublicShare,
  onChallengeStoryShare,
  onShowToast,
}: FriendChallengeCardProps) {
  const [busyAction, setBusyAction] = useState<
    "copy" | "whatsapp" | "story" | null
  >(null);
  const [copied, setCopied] = useState(false);
  const [activeChallengeUrl, setActiveChallengeUrl] = useState<string | null>(
    null
  );

  const resolveChallengeUrl = async (): Promise<string | null> => {
    if (activeChallengeUrl) return activeChallengeUrl;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";

    let resolvedSlug = shareSlug ?? null;
    if (!resolvedSlug && onEnsurePublicShare) {
      const publicUrl = await onEnsurePublicShare();
      if (publicUrl) {
        try {
          const parsed = new URL(publicUrl);
          const match = parsed.pathname.match(/\/share\/([^/]+)/);
          if (match?.[1]) resolvedSlug = decodeURIComponent(match[1]);
        } catch {
          // Fallback to /create challenge URL below
        }
      }
    }

    const challengeUrl = buildChallengeShareUrl({
      origin,
      shareSlug: resolvedSlug,
      templateSlug,
      challengerName,
      referralCode,
    });
    setActiveChallengeUrl(challengeUrl);
    return challengeUrl;
  };

  const handleCopyChallenge = async () => {
    setBusyAction("copy");
    try {
      const url = await resolveChallengeUrl();
      if (!url) return;
      await navigator.clipboard.writeText(url).catch(() => undefined);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
      trackClientEvent(ERA_EVENTS.CHALLENGE_CREATED, {
        transformationId,
        templateSlug,
        channel: "copy_link",
      });
      onShowToast?.("Friend Challenge link copied!");
    } finally {
      setBusyAction(null);
    }
  };

  const handleWhatsAppChallenge = async () => {
    setBusyAction("whatsapp");
    try {
      const url = await resolveChallengeUrl();
      if (!url) return;
      const msg = buildChallengeShareMessage({
        templateName,
        challengerName,
        challengeUrl: url,
        rewardCredits,
      });
      trackClientEvent(ERA_EVENTS.CHALLENGE_CREATED, {
        transformationId,
        templateSlug,
        channel: "whatsapp",
      });
      window.open(
        `https://wa.me/?text=${encodeURIComponent(msg)}`,
        "_blank",
        "noopener,noreferrer"
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleStoryChallenge = async () => {
    if (!onChallengeStoryShare) return;
    setBusyAction("story");
    try {
      await onChallengeStoryShare();
      trackClientEvent(ERA_EVENTS.CHALLENGE_CREATED, {
        transformationId,
        templateSlug,
        channel: "instagram_story",
      });
    } finally {
      setBusyAction(null);
    }
  };

  if (variant === "accept") {
    const cleanHandle = challengerName?.trim().replace(/^@+/, "");
    const acceptHref = buildRecreateHref({
      templateSlug,
      referralCode,
      challengerName: cleanHandle,
      shareSlug,
      isChallenge: true,
    });

    return (
      <div
        className={`rounded-[24px] border p-5 transition ${
          highlighted
            ? "border-[#e5c99b]/60 bg-gradient-to-br from-[#e5c99b]/15 via-[#141418] to-[#0e0e12] shadow-[0_16px_45px_rgba(229,201,155,0.12)]"
            : "border-white/12 bg-[#141418]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5c99b]/40 bg-[#e5c99b]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#e5c99b]">
              <Flame className="h-3 w-3" />
              {highlighted ? "Friend Challenge Active" : "Friend Challenge"}
            </span>
            <h2 className="mt-3 font-editorial text-2xl text-[#f6f4ef]">
              {cleanHandle
                ? `@${cleanHandle} dared you to try ${templateName}`
                : `Can you beat this ${templateName} ERA?`}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9c9aa6]">
              Upload one selfie to unlock your own{" "}
              <strong className="text-[#f6f4ef]">{templateName}</strong> portrait
              {referralCode
                ? ` — you get 1 free credit and your friend earns +${rewardCredits} bonus credits once yours finishes.`
                : " and send your version back to the group chat."}
            </p>
          </div>
          <Users className="mt-1 h-5 w-5 shrink-0 text-[#e5c99b]" />
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={acceptHref}
            onClick={() =>
              trackClientEvent(ERA_EVENTS.CHALLENGE_ACCEPTED, {
                templateSlug,
                shareSlug,
                challengerName: cleanHandle,
              })
            }
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2] active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Accept Challenge &amp; Try Now
          </Link>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleWhatsAppChallenge}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-50"
          >
            {busyAction === "whatsapp" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MessageCircle className="h-3.5 w-3.5" />
            )}
            Forward to Group
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[22px] border border-[#e5c99b]/30 bg-gradient-to-br from-[#e5c99b]/10 via-[#111116] to-[#0e0e12] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
            <Flame className="h-3 w-3" />
            Friend Challenge · +{rewardCredits} Referral Credits
          </span>
          <h4 className="mt-1.5 font-editorial text-2xl text-[#f6f4ef]">
            Challenge friends to beat your ERA
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#9c9aa6]">
            Send your challenge link to friends or a group chat. Your original
            photo stays private — friends see only your watermarked result and
            try{" "}
            <span className="text-[#f6f4ef]">{templateName}</span> themselves.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={handleWhatsAppChallenge}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-400/90 px-4 py-2.5 text-xs font-semibold text-[#0b0b0d] transition hover:bg-emerald-300 disabled:opacity-50"
        >
          {busyAction === "whatsapp" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <MessageCircle className="h-3.5 w-3.5" />
          )}
          WhatsApp Challenge
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={handleCopyChallenge}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f6f4ef] transition hover:bg-white/10 disabled:opacity-50"
        >
          {busyAction === "copy" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? "Challenge Copied" : "Copy Challenge Link"}
        </button>

        {onChallengeStoryShare ? (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleStoryChallenge}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#e5c99b]/40 bg-[#e5c99b]/12 px-4 py-2.5 text-xs font-medium text-[#e5c99b] transition hover:bg-[#e5c99b]/20 disabled:opacity-50"
          >
            {busyAction === "story" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            Challenge Story (9:16)
          </button>
        ) : null}
      </div>

      {activeChallengeUrl ? (
        <p className="mt-3 truncate rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[10px] text-[#9c9aa6]">
          {activeChallengeUrl}
        </p>
      ) : null}
    </div>
  );
}
