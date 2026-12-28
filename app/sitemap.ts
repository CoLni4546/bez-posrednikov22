import type { MetadataRoute } from "next";

const BASE = "https://bezposrednikov22.site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages = [
    "",
    "/?cat=rent",
    "/?cat=daily",
    "/about",
    "/contacts",
    "/reviews",
    "/rules",
    "/contracts",
    "/early-access",
    "/terms",
    "/privacy",
  ];
  return pages.map((p) => ({
    url: BASE + p,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.7,
  }));
}