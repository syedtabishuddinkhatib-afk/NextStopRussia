import { PublicShell } from "@/components/PublicShell";
import { PageSectionRenderer } from "@/components/PageSectionRenderer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getPublishedPageWithSections } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const page = await getPublishedPageWithSections({ slug: "terms-and-conditions" });
  return (
    <PublicShell>
      <section className="brand-bg text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: page?.title || "Terms & Conditions" }]} light />
          <h1 className="text-3xl font-bold">{page?.title || "Terms & Conditions"}</h1>
          {page?.subtitle && <p className="mt-2 text-sm text-slate-200">{page.subtitle}</p>}
        </div>
      </section>
      {page && <PageSectionRenderer sections={page.sections} />}
    </PublicShell>
  );
}
