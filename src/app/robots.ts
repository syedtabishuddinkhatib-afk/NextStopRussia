import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSiteSettings();
  const base = (settings.seo.canonicalDomain || process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  return {
    rules: settings.seo.robotsIndex
      ? [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/admin"] }]
      : [{ userAgent: "*", disallow: "/" }],
    sitemap: `${base}/sitemap.xml`,
  };
}
