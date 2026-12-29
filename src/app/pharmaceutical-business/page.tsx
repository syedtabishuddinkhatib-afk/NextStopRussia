import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, FlaskConical, Package, ShieldAlert } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqAccordion } from "@/components/FaqAccordion";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pharmaceutical Business — Consultancy & Product Portfolio",
  description: "Russian pharmaceutical market entry consultancy for Indian pharma companies, plus our own pharmaceutical product portfolio for professional B2B enquiries.",
};

export default async function PharmaceuticalBusinessPage() {
  const [featuredProducts, faqs] = await Promise.all([
    prisma.product.findMany({
      where: { domain: "pharma", status: "published" },
      include: { category: true },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 3,
    }),
    prisma.faq.findMany({ where: { category: "pharma", isVisible: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Pharmaceutical Business" }]} light />
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <FlaskConical className="h-3.5 w-3.5" /> India – Russia Healthcare Corridor
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Pharmaceutical Consultancy &amp; Product Portfolio
            </h1>
            <p className="mt-4 text-base text-slate-200 leading-relaxed">
              We operate two clearly separated divisions: (A) market-entry consultancy supporting Indian pharmaceutical manufacturers entering Russia, and (B) our own registered pharmaceutical product supply portfolio.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
          <span>
            Professional B2B portal only. We do not sell medicines online or provide medical advice/prescriptions. Only verified, administrator-approved regulatory and product information is published.
          </span>
        </div>

        {/* Distinct A vs B Division Cards */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 flex flex-col shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 brand-text">
              <Briefcase className="h-6 w-6" />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wider brand-accent-text">Division A</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Pharmaceutical Consultancy &amp; Market Entry</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 flex-1">
              Strategic support for Indian pharmaceutical companies introducing, registering, launching, and expanding approved products in Russia — covering market research, regulatory coordination, market access, distribution partnerships, and portfolio representation.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/pharmaceutical-business/consultancy" className="brand-bg inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white">
                Explore Consultancy Services <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact?category=pharma_consultancy" className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                Consultancy Enquiry
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-8 flex flex-col">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 brand-text">
              <Package className="h-6 w-6" />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wider brand-accent-text">Division B</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Our Pharmaceutical Products Portfolio</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 flex-1">
              Dynamic, searchable B2B catalogue presenting our own pharmaceutical products supplied from India into authorised markets. Browse categories, review verified product specifications, and submit trade or distribution enquiries.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/pharmaceutical-business/products" className="brand-bg inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white">
                Browse Product Catalogue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact?category=pharma_supply" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                Product Supply Enquiry
              </Link>
            </div>
          </div>
        </div>

        {featuredProducts.length > 0 && (
          <div className="mt-16">
            <div className="flex items-end justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Selected Pharmaceutical Products</h2>
              <Link href="/pharmaceutical-business/products" className="text-sm font-semibold brand-text hover:underline">
                View full catalogue →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {featuredProducts.map((p) => (
                <Link key={p.id} href={`/pharmaceutical-business/products/${p.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 hover:shadow-md transition-all">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{p.category?.name || "Pharmaceutical"}</p>
                  <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{p.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-3">{p.shortDescription}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-16 max-w-4xl">
          <h2 className="text-2xl font-bold text-slate-900 mb-5">Pharmaceutical Business FAQs</h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>
    </PublicShell>
  );
}
