import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ProductCatalogueView } from "@/components/ProductCatalogueView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pharmaceutical Products Catalogue",
  description: "Searchable B2B pharmaceutical product portfolio for trade, distribution, and documentation enquiries.",
};

export default async function PharmaProductsPage(context: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const params = await context.searchParams;
  return (
    <PublicShell>
      <ProductCatalogueView
        domain="pharma"
        searchParams={params}
        heading="Our Pharmaceutical Products"
        subheading="Dynamic pharmaceutical product catalogue for professional trade and distribution enquiries. Products added from the Admin Panel appear here automatically."
        breadcrumbs={[
          { label: "Pharmaceutical Business", href: "/pharmaceutical-business" },
          { label: "Product Catalogue" },
        ]}
      />
    </PublicShell>
  );
}
