"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useEra } from "@/context/EraContext";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import {
  getStoredReferralCode,
  persistReferralCode,
} from "@/components/analytics/AnalyticsTracker";
import { buildAuthWithNextHref } from "@/lib/viral/challenge";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const safeNextPath = nextPath.startsWith("/") ? nextPath : "/dashboard";
  const queryRef = searchParams.get("ref");
  useEffect(() => {
    if (queryRef) persistReferralCode(queryRef);
  }, [queryRef]);

  const { supabaseConfigured, refreshAccountData } = useEra();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase credentials are not configured in .env.local yet."
      );
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { username: username.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            safeNextPath
          )}`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      trackClientEvent(ERA_EVENTS.USER_SIGNED_UP, {
        method: "email",
        hasReferral: Boolean(getStoredReferralCode()),
      });

      if (data.session) {
        await refreshAccountData();
        router.push(safeNextPath);
        router.refresh();
      } else {
        setConfirmationSent(true);
      }
    } catch {
      setErrorMsg("Unable to create account right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase credentials are not configured in .env.local yet."
      );
      return;
    }

    setOauthLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            safeNextPath
          )}`,
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setOauthLoading(false);
      }
    } catch {
      setErrorMsg("Unable to start Google OAuth.");
      setOauthLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="text-center">
          <SectionEyebrow>Join ERA</SectionEyebrow>
          <h1 className="mt-4 font-editorial text-5xl">
            Create your studio.
          </h1>
          <p className="mt-2 text-sm text-[#9c9aa6]">
            Includes 1 introductory transformation credit and private encrypted
            storage.
          </p>
        </div>

        <div className="mt-8 rounded-[28px] border border-white/10 bg-[#141418] p-6 sm:p-8">
          {!supabaseConfigured ? (
            <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-[#e5c99b]">
              Supabase environment variables are not configured. Set{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              in <code className="font-mono">.env.local</code>.
            </div>
          ) : null}

          {errorMsg ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {confirmationSent ? (
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-300" />
              <h2 className="mt-3 font-editorial text-2xl">Check your inbox</h2>
              <p className="mt-2 text-xs leading-relaxed text-[#d6d3de]">
                We sent a verification link to <strong>{email}</strong>. Click
                it to activate your ERA studio account.
              </p>
              <Link
                href="/login"
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#e5c99b] px-5 py-2 text-xs font-semibold text-[#0b0b0d]"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={oauthLoading}
                onClick={handleGoogleOAuth}
                className="flex w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-[#f6f4ef] transition hover:bg-white/10 disabled:opacity-50"
              >
                {oauthLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                )}
                Sign up with Google
              </button>

              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-white/10" />
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#7b7885]">
                  or with email
                </span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label
                    htmlFor="reg-username"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
                  >
                    Username
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
                    <input
                      id="reg-username"
                      type="text"
                      required
                      minLength={2}
                      maxLength={32}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="aanya_frames"
                      className="w-full rounded-xl border border-white/12 bg-[#0e0e12] py-2.5 pr-4 pl-10 text-sm text-[#f6f4ef] outline-none focus:border-[#e5c99b]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
                  >
                    Email
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl border border-white/12 bg-[#0e0e12] py-2.5 pr-4 pl-10 text-sm text-[#f6f4ef] outline-none focus:border-[#e5c99b]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
                  >
                    Password (min 8 chars)
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
                    <input
                      id="reg-password"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-white/12 bg-[#0e0e12] py-2.5 pr-4 pl-10 text-sm text-[#f6f4ef] outline-none focus:border-[#e5c99b]"
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-[#0e0e12] p-3 text-[11px] leading-relaxed text-[#9c9aa6]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#e5c99b]" />
                  <span>
                    Uploaded photos stay in private storage and are never used
                    for AI model training.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-5 py-3 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2] disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          <p className="mt-6 text-center text-xs text-[#9c9aa6]">
            Already have an account?{" "}
            <Link
              href={buildAuthWithNextHref("/login", safeNextPath, queryRef)}
              className="font-semibold text-[#e5c99b] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b0b0d] pt-36 text-center text-sm text-[#9c9aa6]">
          Loading studio signup...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
