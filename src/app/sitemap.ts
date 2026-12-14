import type { MetadataRoute } from "next";
import { getAppOrigin } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getAppOrigin();

  const staticRoutes = [
    "",
    "/explore",
    "/create",
    "/results",
    "/pricing",
    "/login",
    "/register",
  ];

  return staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : route === "/explore" || route === "/create" ? 0.9 : 0.7,
  }));
}
