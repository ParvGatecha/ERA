import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getAdminSupabaseEnv } from "@/lib/env";

let adminClient: ReturnType<typeof createClient<Database>> | null = null;

/**
 * Service-role Supabase client for privileged server-side operations
 * (atomic credit deductions, signed URL minting, storage cleanup, payment webhooks).
 * NEVER import this module into Client Components.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY VIOLATION: Admin Supabase client cannot be used in browser code."
    );
  }

  if (adminClient) return adminClient;
  const { url, serviceRoleKey } = getAdminSupabaseEnv();
  adminClient = createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return adminClient;
}
