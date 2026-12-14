import { NextResponse } from "next/server";
import { z } from "zod";
import { ALL_ERA_EVENT_NAMES, type EraEventName } from "@/lib/analytics/events";
import { trackServerEvent } from "@/lib/analytics/server";
import { hasSupabasePublicConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { errorResponse } from "@/lib/security/errors";

const TrackSchema = z.object({
  eventName: z.enum(ALL_ERA_EVENT_NAMES as [EraEventName, ...EraEventName[]]),
  properties: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  try {
    const rate = enforceRateLimit({
      key: `analytics:track:${getClientIp(request)}`,
      limit: 60,
      windowMs: 60_000,
    });

    const body: unknown = await request.json().catch(() => null);
    const parsed = TrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { tracked: false, error: "Unsupported analytics event" },
        { status: 400, headers: rate.headers }
      );
    }

    let userId: string | null = null;
    if (hasSupabasePublicConfig()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    }

    await trackServerEvent(
      parsed.data.eventName,
      userId,
      parsed.data.properties ?? {}
    );

    return NextResponse.json({ tracked: true }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}
