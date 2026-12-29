import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar, CheckCircle2, Plane } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { prisma } from "@/lib/prisma";
import { safeJsonParse } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function DestinationDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const destination = await prisma.destination.findUnique({
    where: { slug },
    include: { packages: { where: { status: "active" }, orderBy: { sortOrder: "asc" } } },
  });
  if (!destination || !destination.isVisible) notFound();

  const highlights = safeJsonParse<string[]>(destination.highlightsJson, []);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Travel in Russia", href: "/travel-in-russia" },
              { label: destination.name },
            ]}
            light
          />
          <h1 className="text-3xl font-bold sm:text-4xl">{destination.name} Travel Guide</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-200">{destination.shortDescription}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            {destination.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={destination.coverImageUrl} alt={destination.name} className="w-full max-h-[380px] rounded-2xl object-cover border border-slate-200" />
            )}
            <h2 className="text-xl font-bold text-slate-900">About {destination.name}</h2>
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{destination.description}</p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
              {destination.bestSeason && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Best Season</p>
                  <p className="mt-1 text-sm text-slate-800">{destination.bestSeason}</p>
                </div>
              )}
              {highlights.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Sightseeing Highlights</p>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 mt-0.5 text-teal-600 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Link href="/contact?category=tourism" className="brand-bg block w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-white">
                Customise a {destination.name} Trip
              </Link>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-6">{destination.name} Tour Packages</h2>
          {destination.packages.length === 0 ? (
            <p className="text-sm text-slate-500">No fixed packages currently listed for {destination.name}. Request a customised itinerary above.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {destination.packages.map((pkg) => (
                <Link key={pkg.id} href={`/travel-in-russia/packages/${pkg.slug}`} className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md">
                  <div className="flex h-28 items-center justify-center bg-teal-50 text-teal-700">
                    {pkg.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pkg.coverImageUrl} alt={pkg.title} className="h-full w-full object-cover" />
                    ) : (
                      <Plane className="h-8 w-8" />
                    )}
                  </div>
                  <div className="p-5">
                    <p className="inline-flex items-center gap-1 text-xs text-slate-500"><Calendar className="h-3.5 w-3.5" /> {pkg.durationText}</p>
                    <h3 className="mt-1.5 font-bold text-slate-900 group-hover:underline">{pkg.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{pkg.shortDescription}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
