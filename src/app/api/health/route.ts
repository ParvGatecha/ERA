import { connection, NextResponse } from "next/server";
import { hasSupabaseAdminConfig, hasSupabasePublicConfig } from "@/lib/env";
import { getActiveProviderName, getImageGenerationProvider } from "@/lib/ai/registry";

export async function GET() {
  await connection();
  const publicConfigured = hasSupabasePublicConfig();
  const adminConfigured = hasSupabaseAdminConfig();
  const providerName = getActiveProviderName();

  let providerConfigured = false;
  try {
    providerConfigured = getImageGenerationProvider(providerName).isConfigured();
  } catch {
    providerConfigured = false;
  }

  return NextResponse.json({
    status: publicConfigured && adminConfigured && providerConfigured ? "ready" : "partial",
    supabasePublicConfigured: publicConfigured,
    supabaseAdminConfigured: adminConfigured,
    imageProvider: providerName,
    inferenceProviderConfigured: providerConfigured,
  });
}
