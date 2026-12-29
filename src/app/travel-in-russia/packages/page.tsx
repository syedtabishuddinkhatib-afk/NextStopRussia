import Link from "next/link";
import { Calendar, Plane } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TravelPackagesPage(context: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type = "all" } = await context.searchParams;
  const packages = await prisma.travelPackage.findMany({
    where: {
      status: { in: ["active", "unavailable"] },
      ...(type !== "all" ? { packageType: type } : {}),
    },
    include: { destination: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
  });

  const filters = [
    { key: "all", label: "All Packages" },
    { key: "moscow", label: "Moscow" },
    { key: "saint-petersburg", label: "Saint Petersburg" },
    { key: "combined", label: "Combined Moscow & St. Petersburg" },
    { key: "custom", label: "Customised" },
  ];

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Travel in Russia", href: "/travel-in-russia" }, { label: "Packages" }]} light />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold sm:text-4xl">Russia Tour Packages</h1>
              <p className="mt-2 text-sm text-slate-200">Dynamically managed travel packages — select any itinerary or request a custom tour.</p>
            </div>
            <Link href="/travel-in-russia#customise-trip" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 shrink-0">
              Customise Your Russia Trip
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap gap-2">
          {filters.map((f) => (
            <Link
              key={f.key}
              href={f.key === "all" ? "/travel-in-russia/packages" : `/travel-in-russia/packages?type=${f.key}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${type === f.key ? "brand-bg border-transparent text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}
            >
              {f.label}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <Link
              key={pkg.id}
              href={`/travel-in-russia/packages/${pkg.slug}`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md transition-all"
            >
              {pkg.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pkg.coverImageUrl} alt={pkg.title} loading="lazy" className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-32 items-center justify-center bg-teal-50 text-teal-700">
                  <Plane className="h-9 w-9" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {pkg.durationText}</span>
                  {pkg.status === "unavailable" && <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">Unavailable</span>}
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{pkg.title}</h2>
                <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-3">{pkg.shortDescription}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    {pkg.pricingMode === "indicative" && pkg.indicativePrice
                      ? `From ${pkg.currency} ${pkg.indicativePrice.toLocaleString()}`
                      : "Request a Quote"}
                  </span>
                  <span className="font-semibold brand-text">View Package →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
