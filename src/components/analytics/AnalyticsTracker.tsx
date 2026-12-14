"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { initPostHogClient, trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";

const REF_STORAGE_KEY = "era_pending_referral_code";

export function persistReferralCode(code: string | null | undefined) {
  if (typeof window === "undefined" || !code) return;
  const cleaned = code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,24}$/.test(cleaned)) return;
  try {
    window.sessionStorage.setItem(REF_STORAGE_KEY, cleaned);
  } catch {
    // Ignore storage quota issues
  }
  try {
    window.localStorage.setItem(REF_STORAGE_KEY, cleaned);
  } catch {
    // Ignore storage quota issues
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    initPostHogClient();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref");
      if (ref) {
        persistReferralCode(ref);
      }
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/") {
      trackClientEvent(ERA_EVENTS.LANDING_PAGE_VISITED, { path: "/" });
    }
  }, [pathname]);

  return null;
}

export function getStoredReferralCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const sessionCode = window.sessionStorage.getItem(REF_STORAGE_KEY);
    if (sessionCode) return sessionCode;
  } catch {
    // Ignore storage read errors
  }
  try {
    return window.localStorage.getItem(REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStoredReferralCode() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
