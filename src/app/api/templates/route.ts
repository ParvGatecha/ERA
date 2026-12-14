import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabasePublicConfig } from "@/lib/env";
import { errorResponse } from "@/lib/security/errors";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  try {
    const rate = enforceRateLimit({
      key: `templates:get:${getClientIp(request)}`,
      limit: 60,
      windowMs: 60_000,
    });

    if (!hasSupabasePublicConfig()) {
      return NextResponse.json(
        {
          code: "SUPABASE_NOT_CONFIGURED",
          error:
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
        },
        { status: 503, headers: rate.headers }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("templates")
      .select(
        "id, slug, name, description, category, preview_image, credit_cost, is_active, is_exclusive, created_at"
      )
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json(
        { code: "TEMPLATES_QUERY_FAILED", error: error.message },
        { status: 500, headers: rate.headers }
      );
    }

    return NextResponse.json({ templates: data ?? [] }, { headers: rate.headers });
  } catch (error) {
    return errorResponse(error);
  }
}
