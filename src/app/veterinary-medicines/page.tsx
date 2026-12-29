import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ProductCatalogueView } from "@/components/ProductCatalogueView";
import { FaqAccordion } from "@/components/FaqAccordion";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Veterinary Medicines from India to Russia",
  description: "Dedicated veterinary pharmaceutical portfolio supplied from India into Russia, maintained strictly separate from human pharmaceuticals.",
};

export default async function VeterinaryMedicinesPage(context: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const [params, faqs] = await Promise.all([
    context.searchParams,
    prisma.faq.findMany({ where: { category: "veterinary", isVisible: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <PublicShell>
      <ProductCatalogueView
        domain="veterinary"
        searchParams={params}
        heading="Veterinary Medicines"
        subheading="A strictly separated veterinary pharmaceutical portfolio sourced from India for Russian distribution and commercial trade enquiries."
        breadcrumbs={[{ label: "Veterinary Medicines" }]}
      />
      {faqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-5">Veterinary Portfolio FAQs</h2>
          <FaqAccordion items={faqs} />
        </section>
      )}
    </PublicShell>
  );
}
