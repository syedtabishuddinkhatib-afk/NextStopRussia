import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { PageSectionRenderer } from "@/components/PageSectionRenderer";
import { getBranding, getPublishedPageWithSections, getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [page, branding, settings] = await Promise.all([
    getPublishedPageWithSections({ isHomepage: true }),
    getBranding(),
    getSiteSettings(),
  ]);
  const title = page?.seoTitle || settings.seo.defaultTitle || branding.tagline;
  return {
    title: { absolute: `${branding.publicBrandName} — ${title}` },
    description: page?.seoDescription || settings.seo.defaultDescription || branding.companyDescription,
  };
}

export default async function HomePage() {
  const page = await getPublishedPageWithSections({ isHomepage: true });
  return (
    <PublicShell>
      {page ? (
        <PageSectionRenderer sections={page.sections} />
      ) : (
        <div className="mx-auto max-w-4xl px-6 py-24 text-center">
          <h1 className="text-3xl font-bold text-slate-900">Homepage Not Yet Published</h1>
          <p className="mt-3 text-slate-600">
            Configure and publish the homepage inside the Admin Panel under Website Pages.
          </p>
        </div>
      )}
    </PublicShell>
  );
}
