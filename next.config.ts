import type { NextConfig } from "next";

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "**.supabase.co",
    pathname: "/storage/v1/object/**",
  },
];

const supabaseUrl = process.env.SUPABASE_URL;
if (supabaseUrl) {
  try {
    const parsed = new URL(supabaseUrl);
    if (!parsed.hostname.endsWith(".supabase.co")) {
      remotePatterns.push({
        protocol: parsed.protocol.replace(":", "") as "http" | "https",
        hostname: parsed.hostname,
        pathname: "/storage/v1/object/**",
      });
    }
  } catch {
    // Ignore invalid URL env
  }
}

const resolvedAppUrl =
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "");

const nextConfig: NextConfig = {
  /* config options here */
  ...(process.env.BUILD_STANDALONE === "true"
    ? { output: "standalone" as const }
    : {}),
  cacheComponents: true,
  partialPrefetching: true,
  env: {
    SUPABASE_URL: supabaseUrl || "",
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",
    APP_URL: resolvedAppUrl,
    POSTHOG_KEY: process.env.POSTHOG_KEY || "",
    POSTHOG_HOST: process.env.POSTHOG_HOST || "https://us.i.posthog.com",
  },
  images: {
    remotePatterns,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
