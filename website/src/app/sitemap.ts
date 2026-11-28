import type { MetadataRoute } from "next";
import { getAllDocs } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    ...getAllDocs().map((d) => ({
      url: `${SITE_URL}${d.href}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
