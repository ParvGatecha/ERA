import { hasSupabaseAdminConfig } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { EraEventName } from "@/lib/analytics/events";

/**
 * Records an analytics event both to PostHog HTTP Capture API (if configured)
 * and to `public.analytics_events` for the internal admin analytics dashboard.
 */
export async function trackServerEvent(
  eventName: EraEventName,
  userId: string | null,
  properties: Record<string, unknown> = {}
) {
  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  const posthogHost = (
    process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com"
  ).replace(/\/+$/, "");

  const tasks: Promise<unknown>[] = [];

  if (posthogKey) {
    tasks.push(
      fetch(`${posthogHost}/capture/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: posthogKey,
          event: eventName,
          distinct_id: userId || "anonymous",
          properties: {
            ...properties,
            $lib: "era-server",
          },
        }),
      }).catch(() => undefined)
    );
  }

  if (hasSupabaseAdminConfig()) {
    const admin = createSupabaseAdminClient();
    tasks.push(
      Promise.resolve(
        admin.from("analytics_events").insert({
          event_name: eventName,
          user_id: userId,
          properties,
        })
      ).catch(() => undefined)
    );
  }

  await Promise.all(tasks);
}
