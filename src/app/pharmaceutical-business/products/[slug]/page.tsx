import { PublicShell } from "@/components/PublicShell";
import { ProductDetailView } from "@/components/ProductDetailView";

export const dynamic = "force-dynamic";

export default async function PharmaProductDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  return (
    <PublicShell>
      <ProductDetailView
        domain="pharma"
        slug={slug}
        breadcrumbs={[
          { label: "Pharmaceutical Business", href: "/pharmaceutical-business" },
          { label: "Products", href: "/pharmaceutical-business/products" },
        ]}
      />
    </PublicShell>
  );
}
