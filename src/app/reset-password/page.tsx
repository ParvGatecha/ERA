"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useEra } from "@/context/EraContext";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { supabaseConfigured, showToast } = useEra();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setErrorMsg("Supabase credentials are not configured.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      showToast("Password updated");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Unable to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-md px-4 sm:px-6">
        <div className="text-center">
          <SectionEyebrow>Security</SectionEyebrow>
          <h1 className="mt-4 font-editorial text-5xl">Set new password.</h1>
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

          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label
                htmlFor="new-pw"
                className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
              >
                New Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-[#0e0e12] py-2.5 pr-4 pl-10 text-sm text-[#f6f4ef] outline-none focus:border-[#e5c99b]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-pw"
                className="block font-mono text-[11px] uppercase tracking-wider text-[#9c9aa6]"
              >
                Confirm Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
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
                  Updating...
                </>
              ) : (
                "Update Password"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
