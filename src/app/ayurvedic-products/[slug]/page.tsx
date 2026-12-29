import { PublicShell } from "@/components/PublicShell";
import { ProductDetailView } from "@/components/ProductDetailView";

export const dynamic = "force-dynamic";

export default async function AyurvedicProductDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  return (
    <PublicShell>
      <ProductDetailView
        domain="ayurvedic"
        slug={slug}
        breadcrumbs={[{ label: "Herbals(Ayurvedic)", href: "/ayurvedic-products" }]}
      />
    </PublicShell>
  );
}
