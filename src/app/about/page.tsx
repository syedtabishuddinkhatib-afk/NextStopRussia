import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { PageSectionRenderer } from "@/components/PageSectionRenderer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getPublishedPageWithSections } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPageWithSections({ slug: "about" });
  return {
    title: page?.seoTitle || page?.title || "About Us",
    description: page?.seoDescription || page?.subtitle || undefined,
  };
}

export default async function AboutPage() {
  const page = await getPublishedPageWithSections({ slug: "about" });
  return (
    <PublicShell>
      <section className="brand-bg text-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: page?.title || "About Us" }]} light />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{page?.title || "About Us"}</h1>
          {page?.subtitle && <p className="mt-3 max-w-3xl text-sm sm:text-base text-slate-200">{page.subtitle}</p>}
        </div>
      </section>
      {page ? (
        <PageSectionRenderer sections={page.sections} />
      ) : (
        <div className="mx-auto max-w-4xl px-6 py-20 text-center text-slate-600">
          This page can be edited and published from Admin Panel → Website Pages.
        </div>
      )}
    </PublicShell>
  );
}
