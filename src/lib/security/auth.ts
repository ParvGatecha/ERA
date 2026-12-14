import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabasePublicConfig } from "@/lib/env";
import { ApiError } from "@/lib/security/errors";

export async function requireAuthenticatedUser() {
  if (!hasSupabasePublicConfig()) {
    throw new ApiError(
      503,
      "SUPABASE_NOT_CONFIGURED",
      "Supabase environment variables are not configured on the server."
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ApiError(
      401,
      "UNAUTHORIZED",
      "Authentication required. Please sign in to continue."
    );
  }

  return { user, supabase };
}
