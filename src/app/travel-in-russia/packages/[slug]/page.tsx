import { notFound } from "next/navigation";
import { Calendar, CheckCircle2, XCircle, Compass } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EnquiryForm } from "@/components/EnquiryForm";
import { prisma } from "@/lib/prisma";
import { safeJsonParse } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function TravelPackageDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const pkg = await prisma.travelPackage.findUnique({
    where: { slug },
    include: { destination: true },
  });
  if (!pkg || pkg.status === "draft" || pkg.status === "archived") notFound();

  const inclusions = safeJsonParse<string[]>(pkg.inclusionsJson, []);
  const exclusions = safeJsonParse<string[]>(pkg.exclusionsJson, []);
  const optionalActivities = safeJsonParse<string[]>(pkg.optionalActivitiesJson, []);
  const itinerary = safeJsonParse<Array<{ day: number | string; title: string; description: string }>>(pkg.itineraryJson, []);
  const gallery = safeJsonParse<Array<{ url: string; alt?: string }>>(pkg.galleryJson, []);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Travel in Russia", href: "/travel-in-russia" },
              { label: "Packages", href: "/travel-in-russia/packages" },
              { label: pkg.title },
            ]}
            light
          />
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-200 mb-2">
            <span className="inline-flex items-center gap-1 rounded bg-white/15 px-2.5 py-0.5"><Calendar className="h-3.5 w-3.5" /> {pkg.durationText}</span>
            {pkg.destination && <span className="rounded bg-white/10 px-2.5 py-0.5">{pkg.destination.name}</span>}
            <span className="rounded bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-100">
              {pkg.pricingMode === "indicative" && pkg.indicativePrice
                ? `Indicative: ${pkg.currency} ${pkg.indicativePrice.toLocaleString()}`
                : "Request a Quote"}
            </span>
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">{pkg.title}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            {pkg.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pkg.coverImageUrl} alt={pkg.title} className="w-full max-h-[400px] rounded-2xl border border-slate-200 object-cover" />
            )}
            {gallery.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {gallery.map((g, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={g.url} alt={g.alt || pkg.title} className="h-24 w-full rounded-lg object-cover border border-slate-200" />
                ))}
              </div>
            )}

            <div>
              <h2 className="text-xl font-bold text-slate-900">Package Overview</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">{pkg.description || pkg.shortDescription}</p>
            </div>

            {itinerary.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-4">Day-by-Day Itinerary</h2>
                <div className="space-y-3">
                  {itinerary.map((day, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider brand-accent-text">Day {day.day}</p>
                      <h3 className="mt-0.5 text-base font-bold text-slate-900">{day.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{day.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {inclusions.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
                  <h3 className="text-sm font-bold text-emerald-900 mb-2">Inclusions</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {inclusions.map((x, i) => (
                      <li key={i} className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-600 shrink-0" /><span>{x}</span></li>
                    ))}
                  </ul>
                </div>
              )}
              {exclusions.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Exclusions</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {exclusions.map((x, i) => (
                      <li key={i} className="flex items-start gap-2"><XCircle className="h-3.5 w-3.5 mt-0.5 text-slate-400 shrink-0" /><span>{x}</span></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {optionalActivities.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2"><Compass className="h-4 w-4 brand-accent-text" /> Optional Experiences</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                  {optionalActivities.map((o, i) => <li key={i}>• {o}</li>)}
                </ul>
              </div>
            )}

            {(pkg.accommodationInfo || pkg.transportInfo || pkg.seasonalInfo) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
                {pkg.accommodationInfo && <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><strong className="block text-slate-900 mb-1">Accommodation</strong><span className="text-slate-600">{pkg.accommodationInfo}</span></div>}
                {pkg.transportInfo && <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><strong className="block text-slate-900 mb-1">Transportation</strong><span className="text-slate-600">{pkg.transportInfo}</span></div>}
                {pkg.seasonalInfo && <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><strong className="block text-slate-900 mb-1">Seasonal Notes</strong><span className="text-slate-600">{pkg.seasonalInfo}</span></div>}
              </div>
            )}

            {/* Local Guide Assistance Availability for this Package */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Local Guide Assistance</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {pkg.guideServiceMode === "included"
                    ? "Included in this travel package"
                    : pkg.guideServiceMode === "optional_paid"
                    ? "Available as an optional paid add-on"
                    : pkg.guideServiceMode === "unavailable"
                    ? "Not available for this package"
                    : "Available through a separate quotation"}
                </p>
                {pkg.guideServiceNote && (
                  <p className="mt-1 text-xs text-slate-600">{pkg.guideServiceNote}</p>
                )}
              </div>
              {pkg.guideServiceMode !== "unavailable" && (
                <a
                  href={`/travel-in-russia/guide-support?mode=existing_package&package=${encodeURIComponent(pkg.title)}${pkg.destination ? `&city=${encodeURIComponent(pkg.destination.name)}` : ""}#guide-booking-form`}
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 text-center"
                >
                  Request Guide Assistance
                </a>
              )}
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <h2 className="text-lg font-bold text-slate-900">Enquire or Customise This Tour</h2>
              <p className="mt-1 text-xs text-slate-600 mb-5">
                Tell us your travel dates and group size to tailor <strong>{pkg.title}</strong>.
              </p>
              <EnquiryForm
                defaultCategory="tourism"
                lockCategory
                compact
                prefillSubject={`Tour Enquiry: ${pkg.title}`}
                prefillPayload={{ preferredDestinations: pkg.destination?.name || pkg.title, duration: pkg.durationText }}
                relatedEntityType="travel_package"
                relatedEntityId={pkg.id}
                submitLabel="Request Quote / Customise"
              />
            </div>
          </aside>
        </div>
      </section>
    </PublicShell>
  );
}
