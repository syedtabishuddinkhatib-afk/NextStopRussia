import { PublicShell } from "@/components/PublicShell";
import { ProductDetailView } from "@/components/ProductDetailView";

export const dynamic = "force-dynamic";

export default async function VeterinaryProductDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  return (
    <PublicShell>
      <ProductDetailView
        domain="veterinary"
        slug={slug}
        breadcrumbs={[{ label: "Veterinary Medicines", href: "/veterinary-medicines" }]}
      />
    </PublicShell>
  );
}
