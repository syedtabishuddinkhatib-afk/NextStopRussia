import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { PageSectionRenderer } from "@/components/PageSectionRenderer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getPublishedPageWithSections } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const page = await getPublishedPageWithSections({ slug });
  if (!page) return { title: "Page Not Found" };
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle || undefined,
    robots: page.noIndex ? { index: false, follow: false } : undefined,
    ...(page.canonicalUrl ? { alternates: { canonical: page.canonicalUrl } } : {}),
  };
}

export default async function DynamicCmsPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const page = await getPublishedPageWithSections({ slug });
  if (!page) notFound();

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: page.title }]} light />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
          {page.subtitle && <p className="mt-3 max-w-3xl text-sm text-slate-200">{page.subtitle}</p>}
        </div>
      </section>
      <PageSectionRenderer sections={page.sections} />
    </PublicShell>
  );
}
