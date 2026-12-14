import type { MetadataRoute } from "next";
import { getAppOrigin } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/pricing", "/share/"],
        disallow: ["/dashboard", "/admin", "/api", "/auth"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
