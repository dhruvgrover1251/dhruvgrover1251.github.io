import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";
import { POSTS } from "./blog/posts";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = POSTS.map((p) => p.updated ?? p.date).sort().at(-1);
  return [
    { url: SITE_URL, lastModified: latest, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/blog`, lastModified: latest, changeFrequency: "weekly", priority: 0.9 },
    ...POSTS.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.updated ?? p.date, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
