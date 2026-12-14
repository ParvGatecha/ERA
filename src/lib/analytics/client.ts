"use client";

import posthog from "posthog-js";
import type { EraEventName } from "@/lib/analytics/events";

let initialized = false;

export function initPostHogClient() {
  if (typeof window === "undefined" || initialized) return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  const host =
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

  if (!key) return;

  posthog.init(key, {
    api_host: host,
    capture_pageview: false,
    persistence: "localStorage+cookie",
  });
  initialized = true;
}

export function identifyPostHogUser(
  userId: string,
  properties?: Record<string, unknown>
) {
  if (typeof window === "undefined") return;
  initPostHogClient();
  if (initialized) {
    posthog.identify(userId, properties);
  }
}

export function resetPostHogUser() {
  if (typeof window === "undefined" || !initialized) return;
  posthog.reset();
}

export function trackClientEvent(
  eventName: EraEventName,
  properties: Record<string, unknown> = {}
) {
  if (typeof window === "undefined") return;
  initPostHogClient();
  if (initialized) {
    posthog.capture(eventName, properties);
  }

  // Mirror lightweight event to first-party backend for /admin/analytics
  void fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventName, properties }),
    keepalive: true,
  }).catch(() => undefined);
}
