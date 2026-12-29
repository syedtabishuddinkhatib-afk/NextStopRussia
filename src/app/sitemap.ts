import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getSiteSettings();
  const base = (settings.seo.canonicalDomain || process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  const staticRoutes = [
    "",
    "/about",
    "/partners",
    "/study-in-russia",
    "/study-in-russia/universities",
    "/travel-in-russia",
    "/travel-in-russia/packages",
    "/travel-in-russia/guide-support",
    "/workforce-solutions",
    "/pharmaceutical-business",
    "/pharmaceutical-business/consultancy",
    "/pharmaceutical-business/products",
    "/ayurvedic-products",
    "/veterinary-medicines",
    "/news",
    "/contact",
    "/privacy-policy",
    "/terms-and-conditions",
    "/cookies-policy",
  ].map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
  }));

  const [pages, universities, destinations, packages, workers, products, posts] = await Promise.all([
    prisma.page.findMany({ where: { status: "published", isSystem: false, noIndex: false }, select: { slug: true, updatedAt: true } }),
    prisma.university.findMany({ where: { status: "published" }, select: { slug: true, updatedAt: true } }),
    prisma.destination.findMany({ where: { isVisible: true }, select: { slug: true, updatedAt: true } }),
    prisma.travelPackage.findMany({ where: { status: "active" }, select: { slug: true, updatedAt: true } }),
    prisma.workerCategory.findMany({ where: { status: "published" }, select: { slug: true, updatedAt: true } }),
    prisma.product.findMany({ where: { status: "published" }, select: { domain: true, slug: true, updatedAt: true } }),
    prisma.post.findMany({ where: { status: "published" }, select: { slug: true, updatedAt: true } }),
  ]);

  const dynamicEntries: MetadataRoute.Sitemap = [
    ...pages.map((p) => ({ url: `${base}/pages/${p.slug}`, lastModified: p.updatedAt })),
    ...universities.map((u) => ({ url: `${base}/study-in-russia/universities/${u.slug}`, lastModified: u.updatedAt })),
    ...destinations.map((d) => ({ url: `${base}/travel-in-russia/destinations/${d.slug}`, lastModified: d.updatedAt })),
    ...packages.map((pkg) => ({ url: `${base}/travel-in-russia/packages/${pkg.slug}`, lastModified: pkg.updatedAt })),
    ...workers.map((w) => ({ url: `${base}/workforce-solutions/${w.slug}`, lastModified: w.updatedAt })),
    ...products.map((prod) => {
      const prefix =
        prod.domain === "pharma"
          ? "/pharmaceutical-business/products"
          : prod.domain === "ayurvedic"
          ? "/ayurvedic-products"
          : "/veterinary-medicines";
      return { url: `${base}${prefix}/${prod.slug}`, lastModified: prod.updatedAt };
    }),
    ...posts.map((post) => ({ url: `${base}/news/${post.slug}`, lastModified: post.updatedAt })),
  ];

  return [...staticRoutes, ...dynamicEntries];
}
