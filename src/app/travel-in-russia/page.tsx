import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Compass, MapPin, Plane } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqAccordion } from "@/components/FaqAccordion";
import { EnquiryForm } from "@/components/EnquiryForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Travel & Tourism in Russia",
  description: "Moscow, Saint Petersburg, combined Russia tour packages, destination guides, and customised Russia trip itineraries.",
};

export default async function TravelInRussiaPage() {
  const [destinations, packages, faqs] = await Promise.all([
    prisma.destination.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" } }),
    prisma.travelPackage.findMany({
      where: { status: "active" },
      include: { destination: true },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 6,
    }),
    prisma.faq.findMany({ where: { category: "travel", isVisible: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Travel in Russia" }]} light />
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <Plane className="h-3.5 w-3.5" /> Russia Travel & Tourism
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Moscow, Saint Petersburg & Bespoke Russia Journeys
            </h1>
            <p className="mt-4 text-base text-slate-200 leading-relaxed">
              Every traveller has different dates, pace, and interests. Browse curated destination packages or customise your own multi-city Russia itinerary.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#customise-trip" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100">
                <Compass className="h-4 w-4" /> Customise Your Russia Trip
              </a>
              <Link href="/travel-in-russia/packages" className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20">
                View All Packages <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Primary Destinations</h2>
        <p className="mt-2 text-sm text-slate-600">Explore our destination guides — new Russian cities can be added anytime from the Admin Panel.</p>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {destinations.map((d) => (
            <Link
              key={d.id}
              href={`/travel-in-russia/destinations/${d.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md transition-all"
            >
              {d.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.coverImageUrl} alt={d.name} loading="lazy" className="h-52 w-full object-cover" />
              ) : (
                <div className="flex h-36 items-center justify-center bg-teal-900/90 text-white">
                  <MapPin className="h-10 w-10 opacity-80" />
                </div>
              )}
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{d.region || "Russia"}</p>
                <h3 className="mt-1 text-xl font-bold text-slate-900 group-hover:underline">{d.name}</h3>
                <p className="mt-2 text-sm text-slate-600">{d.shortDescription}</p>
                {d.bestSeason && <p className="mt-3 text-xs text-slate-500"><strong>Best Season:</strong> {d.bestSeason}</p>}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Active Packages */}
      <section className="border-y border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Featured Tour Packages</h2>
              <p className="mt-1 text-sm text-slate-600">Every package has a dedicated itinerary page and supports customisation.</p>
            </div>
            <Link href="/travel-in-russia/packages" className="text-sm font-semibold brand-text hover:underline">
              Explore all packages →
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" /> {pkg.durationText}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{pkg.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-3">{pkg.shortDescription}</p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {pkg.pricingMode === "indicative" && pkg.indicativePrice
                        ? `From ${pkg.currency} ${pkg.indicativePrice.toLocaleString()}`
                        : "Request a Quote"}
                    </span>
                    <span className="font-semibold brand-text">View Itinerary →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Local Guide & Travel Assistance Highlight */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-7 sm:p-10 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
              New Tourism Service
            </span>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">Local Guide &amp; Travel Assistance</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Already booked a package or already in Russia independently? Request a dedicated local guide for a few hours, a full day, or your entire stay — without needing to buy a tour package.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/travel-in-russia/guide-support"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              Explore Guide Support <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Customise Your Trip + FAQ */}
      <section id="customise-trip" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
              <h2 className="text-2xl font-bold text-slate-900">Customise Your Russia Trip</h2>
              <p className="mt-1.5 text-sm text-slate-600 mb-6">
                Specify your preferred destinations, duration, travel dates, group size, and special requirements.
              </p>
              <EnquiryForm defaultCategory="tourism" lockCategory submitLabel="Request Custom Itinerary" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Travel FAQs</h2>
            <FaqAccordion items={faqs} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
