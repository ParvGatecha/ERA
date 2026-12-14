"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useEra } from "@/context/EraContext";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

export default function ForgotPasswordPage() {
  const { supabaseConfigured } = useEra();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase credentials are not configured in .env.local yet."
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setSent(true);
    } catch {
      setErrorMsg("Unable to send password reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="text-center">
          <SectionEyebrow>Password Recovery</SectionEyebrow>
          <h1 className="mt-4 font-editorial text-5xl">Reset access.</h1>
          <p className="mt-2 text-sm text-[#9c9aa6]">
            Enter your account email and we&apos;ll send a secure reset link.
          </p>
        </div>

        <div className="mt-8 rounded-[28px] border border-white/10 bg-[#141418] p-6 sm:p-8">
          {errorMsg ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {sent ? (
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-300" />
              <h2 className="mt-3 font-editorial text-2xl">Reset link sent</h2>
              <p className="mt-2 text-xs text-[#d6d3de]">
                Check <strong>{email}</strong> for your password recovery link.
              </p>
              <Link
                href="/login"
                className="mt-5 inline-flex rounded-full bg-[#e5c99b] px-5 py-2 text-xs font-semibold text-[#0b0b0d]"
              >
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
                >
                  Account Email
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-xl border border-white/12 bg-[#0e0e12] py-2.5 pr-4 pl-10 text-sm text-[#f6f4ef] outline-none focus:border-[#e5c99b]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-5 py-3 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2] disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending link...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </button>

              <p className="pt-2 text-center text-xs text-[#9c9aa6]">
                Remembered it?{" "}
                <Link href="/login" className="text-[#e5c99b] hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
