import Link from "next/link";
import { notFound } from "next/navigation";
import { FileDown, Package, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PRODUCT_DOMAIN_META, type ProductDomain } from "@/lib/constants";
import { safeJsonParse, sanitizeUrl } from "@/lib/security";
import { Breadcrumbs } from "./Breadcrumbs";
import { EnquiryForm } from "./EnquiryForm";

export async function ProductDetailView({
  domain,
  slug,
  breadcrumbs,
}: {
  domain: ProductDomain;
  slug: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
}) {
  const product = await prisma.product.findUnique({
    where: { domain_slug: { domain, slug } },
    include: { category: true },
  });
  if (!product || product.status !== "published") notFound();

  const meta = PRODUCT_DOMAIN_META[domain];
  const specs = safeJsonParse<Array<{ label: string; value: string }>>(product.specificationsJson, []);
  const docs = safeJsonParse<Array<{ title: string; url: string }>>(product.documentsJson, []);
  const gallery = safeJsonParse<Array<{ url: string; alt?: string }>>(product.galleryJson, []);

  const detailRows = [
    { label: "Brand Name", value: product.brandName },
    { label: "Generic Name", value: product.genericName },
    { label: "Category", value: product.category?.name },
    { label: "Composition (Approved)", value: product.composition },
    { label: "Dosage Form", value: product.dosageForm },
    { label: "Strength", value: product.strength },
    { label: "Packaging Information", value: product.packagingInfo },
    { label: "Manufacturer", value: product.manufacturer },
    { label: "Sourcing Information", value: product.sourcingInfo },
    { label: "Regulatory / Registration Info", value: product.regulatoryInfo },
    { label: "Markets / Countries Served", value: product.marketsServed },
    ...specs,
  ].filter((r) => r.value && String(r.value).trim().length > 0);

  return (
    <>
      <section className="brand-bg text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[...breadcrumbs, { label: product.name }]} light />
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="rounded bg-white/15 px-2.5 py-0.5 text-xs font-medium">{meta.label}</span>
            {product.category && (
              <span className="rounded bg-white/10 px-2.5 py-0.5 text-xs">{product.category.name}</span>
            )}
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{product.name}</h1>
          {product.genericName && <p className="mt-2 text-sm text-slate-200">{product.genericName}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {product.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.coverImageUrl}
                  alt={product.name}
                  className="w-full max-h-[420px] object-cover"
                />
              ) : (
                <div className="flex h-60 items-center justify-center bg-slate-100 text-slate-400">
                  <Package className="h-14 w-14" />
                </div>
              )}
              {gallery.length > 0 && (
                <div className="grid grid-cols-4 gap-2 p-3 border-t border-slate-100">
                  {gallery.map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={img.url} alt={img.alt || product.name} className="h-20 w-full rounded-lg object-cover border border-slate-200" />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">Overview</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {product.description || product.shortDescription}
              </p>
            </div>

            {detailRows.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-4">Product Information</h2>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-200">
                      {detailRows.map((row, idx) => (
                        <tr key={idx} className={idx % 2 === 0 ? "bg-slate-50/60" : "bg-white"}>
                          <th className="w-2/5 px-4 py-3 text-left font-semibold text-slate-700">{row.label}</th>
                          <td className="px-4 py-3 text-slate-800">{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {docs.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-3">Available Documentation</h2>
                <div className="space-y-2">
                  {docs.map((doc, i) => (
                    <a
                      key={i}
                      href={sanitizeUrl(doc.url) || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 hover:bg-white"
                    >
                      <FileDown className="h-4 w-4 text-slate-500" />
                      <span>{doc.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
              <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
              <span>{meta.disclaimer}</span>
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <h2 className="text-lg font-bold text-slate-900">Enquire About This Product</h2>
              <p className="mt-1 text-xs text-slate-600 mb-5">
                Submit a professional trade, distribution, or documentation enquiry for <strong>{product.name}</strong>.
              </p>
              <EnquiryForm
                defaultCategory={meta.enquiryCategory}
                lockCategory
                compact
                prefillSubject={`Enquiry: ${product.name}`}
                prefillPayload={{ productOfInterest: product.name }}
                relatedEntityType={`product_${domain}`}
                relatedEntityId={product.id}
                submitLabel="Send Product Enquiry"
              />
              <Link
                href={meta.basePath}
                className="mt-5 block text-center text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                ← Back to {meta.label}
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
