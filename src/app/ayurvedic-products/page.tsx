import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ProductCatalogueView } from "@/components/ProductCatalogueView";
import { FaqAccordion } from "@/components/FaqAccordion";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Herbals(Ayurvedic) from India to Russia",
  description: "Explore our dynamic Indian Herbals(Ayurvedic) product portfolio for international supply and distribution enquiries.",
};

export default async function AyurvedicProductsPage(context: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const [params, faqs] = await Promise.all([
    context.searchParams,
    prisma.faq.findMany({ where: { category: "ayurvedic", isVisible: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <PublicShell>
      <ProductCatalogueView
        domain="ayurvedic"
        searchParams={params}
        heading="Herbals(Ayurvedic) from India"
        subheading="Sourced from India for the Russian market. Browse verified product categories, sourcing details, packaging information, and submit distribution or supply enquiries."
        breadcrumbs={[{ label: "Herbals(Ayurvedic)" }]}
      />
      {faqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-5">Herbals(Ayurvedic) Supply FAQs</h2>
          <FaqAccordion items={faqs} />
        </section>
      )}
    </PublicShell>
  );
}
