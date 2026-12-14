"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  identifyPostHogUser,
  resetPostHogUser,
} from "@/lib/analytics/client";
import {
  clearStoredReferralCode,
  getStoredReferralCode,
} from "@/components/analytics/AnalyticsTracker";
import type { ProfileRow, SubscriptionPlan } from "@/types/database";

export interface TransformationWithUrls {
  id: string;
  user_id: string;
  template_id: string;
  template_slug: string | null;
  template_name: string;
  template_category: string | null;
  original_image_path: string | null;
  generated_image_path: string | null;
  original_signed_url: string | null;
  generated_signed_url: string | null;
  status: string;
  generation_cost: number;
  aspect_ratio: "3:4" | "4:5" | "9:16" | "1:1";
  intensity: number;
  finish: string;
  likeness_permission_confirmed: boolean;
  training_opt_out: boolean;
  created_at: string;
}

export interface CollectionWithItems {
  id: string;
  user_id: string;
  name: string;
  is_premium?: boolean;
  created_at: string;
  items: Array<{
    id: string;
    collection_id: string;
    transformation_id: string;
    created_at: string;
    transformation: {
      id: string;
      template_id: string;
      original_image_path: string | null;
      generated_image_path: string | null;
      generated_signed_url: string | null;
      original_signed_url: string | null;
      status: string;
      created_at: string;
    } | null;
  }>;
}

export interface ProfileWithSignedAvatar extends ProfileRow {
  avatar_signed_url?: string | null;
}

interface EraContextValue {
  supabaseConfigured: boolean;
  authLoading: boolean;
  user: User | null;
  profile: ProfileWithSignedAvatar | null;
  credits: number;
  plan: SubscriptionPlan;
  transformations: TransformationWithUrls[];
  collections: CollectionWithItems[];
  refreshAccountData: () => Promise<void>;
  signOut: () => Promise<void>;
  toastMessage: string | null;
  showToast: (message: string) => void;
}

const EraContext = createContext<EraContextValue | undefined>(undefined);

function isPublicSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function EraProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isPublicSupabaseConfigured();
  const [authLoading, setAuthLoading] = useState<boolean>(supabaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileWithSignedAvatar | null>(null);
  const [transformations, setTransformations] = useState<
    TransformationWithUrls[]
  >([]);
  const [collections, setCollections] = useState<CollectionWithItems[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  const refreshAccountData = useCallback(async () => {
    if (!supabaseConfigured) return;
    try {
      const [profileRes, transRes, colRes] = await Promise.all([
        fetch("/api/profile", { cache: "no-store" }),
        fetch("/api/transformations", { cache: "no-store" }),
        fetch("/api/collections", { cache: "no-store" }),
      ]);

      if (profileRes.ok) {
        const data = (await profileRes.json()) as {
          profile?: ProfileWithSignedAvatar;
        };
        setProfile(data.profile ?? null);
      } else if (profileRes.status === 401) {
        setProfile(null);
      }

      if (transRes.ok) {
        const data = (await transRes.json()) as {
          transformations?: TransformationWithUrls[];
        };
        setTransformations(data.transformations ?? []);
      }

      if (colRes.ok) {
        const data = (await colRes.json()) as {
          collections?: CollectionWithItems[];
        };
        setCollections(data.collections ?? []);
      }
    } catch {
      // Network error; state remains cleanly empty
    }
  }, [supabaseConfigured]);

  const attributePendingReferral = useCallback(async () => {
    const code = getStoredReferralCode();
    if (!code) return;
    clearStoredReferralCode();
    await fetch("/api/referrals/attribute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referralCode: code }),
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    let active = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user ?? null);
        setAuthLoading(false);
        if (data.user) {
          identifyPostHogUser(data.user.id, { email: data.user.email });
          void attributePendingReferral().then(() => refreshAccountData());
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        identifyPostHogUser(nextUser.id, { email: nextUser.email });
        void attributePendingReferral().then(() => refreshAccountData());
      } else {
        resetPostHogUser();
        setProfile(null);
        setTransformations([]);
        setCollections([]);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabaseConfigured, refreshAccountData, attributePendingReferral]);

  const signOut = useCallback(async () => {
    if (supabaseConfigured) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    resetPostHogUser();
    setUser(null);
    setProfile(null);
    setTransformations([]);
    setCollections([]);
    showToast("Signed out");
  }, [supabaseConfigured, showToast]);

  const value = useMemo<EraContextValue>(
    () => ({
      supabaseConfigured,
      authLoading,
      user,
      profile,
      credits: profile?.credits ?? 0,
      plan: profile?.subscription_plan ?? "free",
      transformations,
      collections,
      refreshAccountData,
      signOut,
      toastMessage,
      showToast,
    }),
    [
      supabaseConfigured,
      authLoading,
      user,
      profile,
      transformations,
      collections,
      refreshAccountData,
      signOut,
      toastMessage,
      showToast,
    ]
  );

  return (
    <EraContext.Provider value={value}>
      {children}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#19191f]/95 px-5 py-2.5 text-sm font-medium text-[#f6f4ef] shadow-2xl backdrop-blur-xl"
        >
          {toastMessage}
        </div>
      ) : null}
    </EraContext.Provider>
  );
}

export function useEra() {
  const ctx = useContext(EraContext);
  if (!ctx) {
    throw new Error("useEra must be used inside EraProvider");
  }
  return ctx;
}
