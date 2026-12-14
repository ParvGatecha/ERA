import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabasePublicConfig } from "@/lib/env";
import { errorResponse } from "@/lib/security/errors";

export async function POST() {
  try {
    if (!hasSupabasePublicConfig()) {
      return NextResponse.json({ ok: true });
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return NextResponse.json(
        { code: "LOGOUT_FAILED", error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
