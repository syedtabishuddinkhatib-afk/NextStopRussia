import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ExternalLink } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { prisma } from "@/lib/prisma";
import { PARTNER_TYPES, PARTNER_VERTICALS } from "@/lib/constants";
import { sanitizeUrl } from "@/lib/security";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Companies, Brands & Partners",
  description: "Explore the verified companies, brands, manufacturers, and institutions we work with across our international business verticals.",
};

export default async function PartnersPage(context: {
  searchParams: Promise<{ vertical?: string; type?: string }>;
}) {
  const { vertical = "all", type = "all" } = await context.searchParams;

  const partners = await prisma.partner.findMany({
    where: {
      isVisible: true,
      ...(vertical !== "all" ? { businessVertical: vertical } : {}),
      ...(type !== "all" ? { partnerType: type } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Partners & Brands" }]} light />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Companies, Brands &amp; Partners</h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-200">
            Organisations, brands, manufacturers, and institutions we collaborate with across our India–Russia business verticals. Only administrator-verified profiles are published here.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Filters */}
        <div className="mb-8 space-y-3">
          <div className="flex flex-wrap gap-2">
            {PARTNER_VERTICALS.map((v) => (
              <Link
                key={v.value}
                href={`/partners?vertical=${v.value}${type !== "all" ? `&type=${type}` : ""}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                  vertical === v.value ? "brand-bg border-transparent text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {v.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/partners?vertical=${vertical}`}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                type === "all" ? "bg-slate-900 border-slate-900 text-white" : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              All Types
            </Link>
            {PARTNER_TYPES.map((t) => (
              <Link
                key={t.value}
                href={`/partners?vertical=${vertical}&type=${t.value}`}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                  type === t.value ? "bg-slate-900 border-slate-900 text-white" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>

        {partners.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No partners match these filters</h2>
            <p className="mt-1 text-sm text-slate-500">Try selecting &ldquo;All&rdquo; or add verified companies from the Admin Panel.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((p) => {
              const safeHref = p.websiteUrl ? sanitizeUrl(p.websiteUrl) : "";
              const typeLabel = PARTNER_TYPES.find((t) => t.value === p.partnerType)?.label ?? p.partnerType;
              const vertLabel = PARTNER_VERTICALS.find((v) => v.value === p.businessVertical)?.label ?? p.businessVertical;
              return (
                <div key={p.id} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-md transition-all">
                  <div className="flex h-20 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 p-4">
                    {p.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.logoUrl} alt={p.name} loading="lazy" className="max-h-12 w-auto object-contain" />
                    ) : (
                      <Building2 className="h-8 w-8 text-slate-400" />
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">{typeLabel}</span>
                    <span className="rounded bg-slate-50 border border-slate-200 px-2 py-0.5 text-slate-500">{vertLabel}</span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-slate-900">{p.name}</h2>
                  {p.country && <p className="text-xs text-slate-500 mt-0.5">{p.country}</p>}
                  {p.shortDescription && <p className="mt-2.5 flex-1 text-sm text-slate-600 leading-relaxed">{p.shortDescription}</p>}
                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 pt-3 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold brand-text hover:underline"
                    >
                      Visit Official Website <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Interested in Partnering With Us?</h3>
            <p className="text-sm text-slate-600 mt-1">Reach out to discuss distribution, institutional, or cross-border business partnerships.</p>
          </div>
          <Link href="/contact?category=partnership" className="brand-bg shrink-0 rounded-lg px-5 py-2.5 text-sm font-semibold text-white">
            Partnership Enquiry
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
