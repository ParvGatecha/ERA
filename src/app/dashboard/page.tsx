"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bookmark,
  Clock,
  Copy,
  Crown,
  Gift,
  IndianRupee,
  LogOut,
  MessageCircle,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useEra } from "@/context/EraContext";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import {
  buildChallengeShareMessage,
  buildChallengeShareUrl,
} from "@/lib/viral/challenge";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

interface ReferralDashboardData {
  referralCode: string;
  referralUrl: string | null;
  rewardCreditsPerReferral: number;
  stats: {
    total: number;
    pending: number;
    qualified: number;
    creditsEarned: number;
  };
}

interface TransactionItem {
  id: string;
  amount: number;
  credits: number;
  payment_provider: string;
  payment_reference: string;
  status: string;
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const {
    supabaseConfigured,
    authLoading,
    user,
    profile,
    credits,
    plan,
    transformations,
    collections,
    refreshAccountData,
    signOut,
    showToast,
  } = useEra();

  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [referralData, setReferralData] =
    useState<ReferralDashboardData | null>(null);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);

  const username = usernameDraft ?? profile?.username ?? "";

  useEffect(() => {
    if (!user) return;
    fetch("/api/referrals", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReferralDashboardData | null) => {
        if (data) setReferralData(data);
      })
      .catch(() => undefined);

    fetch("/api/transactions", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { transactions: [] }))
      .then((data: { transactions?: TransactionItem[] }) => {
        setTransactions(data.transactions ?? []);
      })
      .catch(() => undefined);
  }, [user]);

  const savedItemCount = collections.reduce(
    (sum, col) => sum + col.items.length,
    0
  );

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim() }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Unable to update username");
        return;
      }
      await refreshAccountData();
      showToast("Profile updated");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Avatar upload failed");
        return;
      }
      await refreshAccountData();
      showToast("Avatar updated");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    const res = await fetch("/api/profile/avatar", { method: "DELETE" });
    if (res.ok) {
      await refreshAccountData();
      showToast("Avatar removed");
    }
  };

  const handleRetry = async (transformationId: string) => {
    setRetryingId(transformationId);
    try {
      const res = await fetch(
        `/api/transformations/${transformationId}/retry`,
        { method: "POST" }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      await refreshAccountData();
      showToast(
        data.message || data.error || (res.ok ? "Retry succeeded" : "Retry failed")
      );
    } finally {
      setRetryingId(null);
    }
  };

  const handleDeleteScope = async (
    transformationId: string,
    scope: "original" | "generated" | "all"
  ) => {
    const res = await fetch(
      `/api/transformations/${transformationId}?scope=${scope}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await refreshAccountData();
      showToast(
        scope === "all"
          ? "Transformation deleted"
          : `Deleted ${scope} photo from private storage`
      );
    } else {
      showToast("Deletion failed");
    }
  };

  const copyReferralLink = async () => {
    if (!referralData?.referralUrl) return;
    await navigator.clipboard
      .writeText(referralData.referralUrl)
      .catch(() => undefined);
    showToast("Referral link copied");
  };

  const launchDashboardFriendChallenge = () => {
    if (!referralData?.referralCode || typeof window === "undefined") return;
    const challengeUrl = buildChallengeShareUrl({
      origin: window.location.origin,
      templateSlug: "cinematic",
      challengerName: profile?.username ?? null,
      referralCode: referralData.referralCode,
    });
    const text = buildChallengeShareMessage({
      templateName: "Become a Movie Star",
      challengerName: profile?.username ?? null,
      challengeUrl,
      rewardCredits: referralData.rewardCreditsPerReferral,
    });
    trackClientEvent(ERA_EVENTS.CHALLENGE_CREATED, {
      templateSlug: "cinematic",
      channel: "whatsapp_dashboard",
    });
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 sm:pt-36">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="h-16 w-64 animate-pulse rounded-2xl bg-white/[0.06]" />
          <div className="grid gap-5 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-[26px] border border-white/10 bg-[#141418]"
              />
            ))}
          </div>
          <div className="h-56 animate-pulse rounded-[28px] border border-white/10 bg-[#141418]" />
        </div>
      </div>
    );
  }

  if (!supabaseConfigured || !user) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] pt-36 pb-24 text-[#f6f4ef]">
        <div className="mx-auto max-w-lg px-4 text-center">
          <SectionEyebrow>Protected Studio</SectionEyebrow>
          <h1 className="mt-4 font-editorial text-5xl">Sign in required.</h1>
          <p className="mt-3 text-sm text-[#9c9aa6]">
            {!supabaseConfigured
              ? "Configure Supabase credentials in .env.local to enable authenticated dashboard access."
              : "Please sign in with your email or Google account to view your private dashboard."}
          </p>
          <Link
            href="/login?next=/dashboard"
            className="mt-6 inline-flex rounded-full bg-[#e5c99b] px-6 py-3 text-xs font-semibold text-[#0b0b0d]"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 overflow-hidden rounded-full border border-white/15 bg-[#141418]">
              {profile?.avatar_signed_url ? (
                <img
                  src={profile.avatar_signed_url}
                  alt={profile.username || "User avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-editorial text-2xl text-[#e5c99b]">
                  {(profile?.username || user.email || "E")
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}
            </div>
            <div>
              <SectionEyebrow>Personal Studio</SectionEyebrow>
              <h1 className="mt-2 font-editorial text-4xl sm:text-5xl">
                {profile?.username || "Creator"}
              </h1>
              <p className="mt-1 font-mono text-xs text-[#9c9aa6]">
                {profile?.email || user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2]"
            >
              <Sparkles className="h-4 w-4" />
              New Transformation
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push("/");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-3 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          <div className="rounded-[26px] border border-white/10 bg-[#141418] p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]">
                Available Credits
              </span>
              <Sparkles className="h-4 w-4 text-[#e5c99b]" />
            </div>
            <p className="mt-4 font-editorial text-5xl text-[#f6f4ef]">
              {credits}
            </p>
            <p className="mt-1 text-xs text-[#9c9aa6]">
              Server-enforced balance (immutable from client)
            </p>
            <Link
              href="/pricing"
              className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#e5c99b] hover:underline"
            >
              Top up with Razorpay (from ₹49)
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-[26px] border border-[#e5c99b]/35 bg-gradient-to-br from-[#1d1a14] to-[#141418] p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#e5c99b]">
                Membership Status
              </span>
              <Crown className="h-4 w-4 text-[#e5c99b]" />
            </div>
            <p className="mt-4 font-editorial text-5xl capitalize text-[#f6f4ef]">
              {plan.replace("_", " ")}
            </p>
            <p className="mt-1 text-xs text-[#d6d3de]">
              {plan === "era_plus"
                ? "Exclusive templates & premium collections unlocked."
                : "Upgrade to ERA Plus (₹199/mo) for exclusive templates."}
            </p>
            <Link
              href="/pricing"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#f6f4ef] px-4 py-1.5 text-xs font-semibold text-[#0b0b0d] hover:bg-[#e5c99b]"
            >
              View Plans
            </Link>
          </div>

          <div className="rounded-[26px] border border-white/10 bg-[#141418] p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]">
                Saved Collection Items
              </span>
              <Bookmark className="h-4 w-4 text-[#a78bfa]" />
            </div>
            <p className="mt-4 font-editorial text-5xl text-[#f6f4ef]">
              {savedItemCount}
            </p>
            <p className="mt-1 text-xs text-[#9c9aa6]">
              Across {collections.length} private collection(s)
            </p>
            <Link
              href="/results"
              className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#f6f4ef] hover:text-[#e5c99b]"
            >
              Open Results Gallery
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Referral Dashboard */}
        <section className="mt-10 rounded-[28px] border border-[#e5c99b]/30 bg-gradient-to-br from-[#191714] to-[#141418] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-[#e5c99b]" />
                <h2 className="font-editorial text-3xl">
                  Referral Program · Earn{" "}
                  {referralData?.rewardCreditsPerReferral ?? 2} Credits
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#9c9aa6]">
                Share your invite link. You earn bonus credits once your friend
                completes their first AI transformation or credit pack purchase.
              </p>
            </div>

            {referralData?.referralUrl ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyReferralLink}
                  className="inline-flex items-center gap-2 rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d] hover:bg-[#edd7b2]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Invite Link ({referralData.referralCode})
                </button>
                <button
                  type="button"
                  onClick={launchDashboardFriendChallenge}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Send Friend Challenge
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#9c9aa6]">
                Total Invited
              </p>
              <p className="mt-1 font-editorial text-3xl">
                {referralData?.stats.total ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#9c9aa6]">
                Pending
              </p>
              <p className="mt-1 font-editorial text-3xl">
                {referralData?.stats.pending ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#9c9aa6]">
                Qualified
              </p>
              <p className="mt-1 font-editorial text-3xl text-emerald-300">
                {referralData?.stats.qualified ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#9c9aa6]">
                Credits Earned
              </p>
              <p className="mt-1 font-editorial text-3xl text-[#e5c99b]">
                {referralData?.stats.creditsEarned ?? 0}
              </p>
            </div>
          </div>
        </section>

        {/* Recent Transformations & Privacy Controls */}
        <section className="mt-10 rounded-[28px] border border-white/10 bg-[#141418] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-[#e5c99b]" />
              <h2 className="font-editorial text-3xl">
                Recent Transformations &amp; Privacy Controls
              </h2>
            </div>
            <span className="font-mono text-xs text-[#9c9aa6]">
              Private RLS · Opted out of model training
            </span>
          </div>

          {transformations.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/12 bg-[#0e0e12] p-8 text-center">
              <p className="font-editorial text-2xl text-[#f6f4ef]">
                No transformations recorded yet
              </p>
              <p className="mt-2 mx-auto max-w-md text-xs leading-relaxed text-[#9c9aa6]">
                Submit a photograph in Create Studio to store it securely in
                your private bucket and manage it here.
              </p>
              <Link
                href="/create"
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#e5c99b] px-5 py-2 text-xs font-semibold text-[#0b0b0d]"
              >
                Open Create Studio
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-white/8">
              {transformations.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0e0e12]">
                      {item.generated_signed_url || item.original_signed_url ? (
                        <img
                          src={
                            item.generated_signed_url ||
                            item.original_signed_url ||
                            ""
                          }
                          alt={item.template_name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div>
                      <p className="font-medium text-[#f6f4ef]">
                        {item.template_name}{" "}
                        <span className="font-mono text-xs text-[#9c9aa6]">
                          · {item.aspect_ratio} · {item.status}
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#7b7885]">
                        {new Date(item.created_at).toLocaleString()} · Consent
                        confirmed
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(item.status === "failed" ||
                      item.status === "awaiting_provider") &&
                    item.original_image_path ? (
                      <button
                        type="button"
                        disabled={retryingId === item.id}
                        onClick={() => handleRetry(item.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e5c99b]/40 px-3 py-1.5 text-[11px] text-[#e5c99b] hover:bg-[#e5c99b]/15 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${
                            retryingId === item.id ? "animate-spin" : ""
                          }`}
                        />
                        {retryingId === item.id ? "Retrying..." : "Retry"}
                      </button>
                    ) : null}
                    {item.original_image_path ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteScope(item.id, "original")}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-[#d6d3de] hover:border-rose-400/40 hover:text-rose-200"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete original
                      </button>
                    ) : null}
                    {item.generated_image_path ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteScope(item.id, "generated")}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-[#d6d3de] hover:border-rose-400/40 hover:text-rose-200"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete generated
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleDeleteScope(item.id, "all")}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 px-3 py-1.5 text-[11px] text-rose-200 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete all
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Payment History */}
        <section className="mt-10 rounded-[28px] border border-white/10 bg-[#141418] p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-[#e5c99b]" />
              <h2 className="font-editorial text-3xl">Payment History</h2>
            </div>
            <Link
              href="/pricing"
              className="text-xs font-medium text-[#e5c99b] hover:underline"
            >
              Add Credits
            </Link>
          </div>

          {transactions.length === 0 ? (
            <p className="mt-4 text-xs text-[#9c9aa6]">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-white/8 text-xs">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-[#f6f4ef]">
                      ₹{tx.amount} · {tx.credits} credits ({tx.payment_provider})
                    </p>
                    <p className="font-mono text-[11px] text-[#7b7885]">
                      Ref: {tx.payment_reference} ·{" "}
                      {new Date(tx.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`inline-flex w-fit rounded-full px-3 py-1 font-mono text-[10px] uppercase ${
                      tx.status === "completed"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : tx.status === "failed"
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-amber-500/15 text-[#e5c99b]"
                    }`}
                  >
                    {tx.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Account Settings */}
        <section className="mt-10 rounded-[28px] border border-white/10 bg-[#141418] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Settings2 className="h-4 w-4 text-[#e5c99b]" />
            <h2 className="font-editorial text-3xl">Account Settings</h2>
          </div>

          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <form onSubmit={handleSaveUsername} className="space-y-4">
              <div>
                <label
                  htmlFor="era-username"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
                >
                  Username
                </label>
                <input
                  id="era-username"
                  type="text"
                  required
                  minLength={2}
                  maxLength={32}
                  value={username}
                  onChange={(e) => setUsernameDraft(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0e0e12] px-3.5 py-2.5 text-sm text-[#f6f4ef] outline-none focus:border-[#e5c99b]"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-[#f6f4ef] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#e5c99b] disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Update Username"}
              </button>
            </form>

            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0e0e12] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#f6f4ef]">
                    Private Avatar Storage
                  </p>
                  <p className="text-xs text-[#9c9aa6]">
                    Stored in <code className="font-mono">era-avatars</code>{" "}
                    (max 5 MB, JPG/PNG/WEBP).
                  </p>
                </div>
                <ShieldCheck className="h-4 w-4 text-[#e5c99b]" />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-[#f6f4ef] hover:bg-white/15">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingAvatar ? "Uploading..." : "Upload Avatar"}
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>

                {profile?.avatar_url ? (
                  <button
                    type="button"
                    onClick={handleDeleteAvatar}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 px-4 py-2 text-xs text-rose-200 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Avatar
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
