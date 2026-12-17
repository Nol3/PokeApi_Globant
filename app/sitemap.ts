import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXTAUTH_URL || "https://poke-api-9egb.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteUrl}/`,
      lastModified: new Date("2026-12-17"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
