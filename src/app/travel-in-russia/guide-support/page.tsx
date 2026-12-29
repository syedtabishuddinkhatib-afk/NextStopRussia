import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Languages,
  MapPin,
  MessageCircle,
  Users,
  User,
  Compass,
  ArrowRight,
} from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageSectionRenderer } from "@/components/PageSectionRenderer";
import { FaqAccordion } from "@/components/FaqAccordion";
import { GuideBookingForm, type GuideBookingMode } from "@/components/GuideBookingForm";
import { prisma } from "@/lib/prisma";
import { getBranding, getPublishedPageWithSections, getSiteSettings } from "@/lib/data";
import { safeJsonParse } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPageWithSections({ slug: "guide-support" });
  return {
    title: page?.seoTitle || "Local Guide & Travel Assistance in Russia",
    description:
      page?.seoDescription ||
      "Request personalised local guide assistance in Moscow, Saint Petersburg, and other Russian cities — for package travellers or independent visitors already in Russia.",
  };
}

export default async function GuideSupportPage(context: {
  searchParams: Promise<{ mode?: string; package?: string; city?: string }>;
}) {
  const [params, branding, settings, cmsPage, services, allLanguages, activeProfiles, durations, destinations, faqs] =
    await Promise.all([
      context.searchParams,
      getBranding(),
      getSiteSettings(),
      getPublishedPageWithSections({ slug: "guide-support" }),
      prisma.guideService.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
      prisma.guideLanguage.findMany({ where: { isAvailable: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
      prisma.guideProfile.findMany({ where: { isActive: true } }),
      prisma.guideDuration.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }] }),
      prisma.destination.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }] }),
      prisma.faq.findMany({ where: { category: "guide", isVisible: true }, orderBy: [{ sortOrder: "asc" }] }),
    ]);

  // Only advertise languages that are BOTH marked available AND backed by at least one active guide profile!
  const verifiedLanguages = allLanguages.filter((lang) =>
    activeProfiles.some((profile) => {
      const langs = safeJsonParse<string[]>(profile.languagesJson, []);
      return langs.some(
        (entry) => entry.toLowerCase() === lang.name.toLowerCase() || entry.toLowerCase() === lang.code.toLowerCase()
      );
    })
  );

  // Cities union from visible Destinations + active guide profiles
  const citySet = new Set<string>();
  for (const d of destinations) citySet.add(d.name);
  for (const p of activeProfiles) citySet.add(p.city);
  const cities = Array.from(citySet);

  const validMode: GuideBookingMode =
    params.mode === "existing_package" || params.mode === "planning_trip" || params.mode === "already_in_russia"
      ? params.mode
      : "already_in_russia";

  const whatsappRaw = settings.contact.whatsapp?.trim() || "";
  const whatsappDigits = whatsappRaw.replace(/[^0-9]/g, "");
  const hasWhatsapp = whatsappDigits.length >= 7 && !whatsappRaw.includes("[placeholder");

  const bookingSteps = [
    { step: "01", title: "Submit Your Request", desc: "Choose whether you have a package, are already in Russia, or are planning ahead." },
    { step: "02", title: "Availability & Language Check", desc: "Our team verifies an active local guide in your city supporting your preferred language(s)." },
    { step: "03", title: "Clear Quotation", desc: "We share confirmed timing, scope, and pricing details before you commit." },
    { step: "04", title: "Meet Your Local Guide", desc: "Receive your meeting point details and enjoy personalised local sightseeing support." },
  ];

  return (
    <PublicShell>
      {/* Dynamic CMS Hero & Intro */}
      {cmsPage && cmsPage.sections.length > 0 ? (
        <PageSectionRenderer sections={cmsPage.sections} />
      ) : (
        <section className="brand-bg text-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Breadcrumbs items={[{ label: "Travel in Russia", href: "/travel-in-russia" }, { label: "Local Guide & Travel Assistance" }]} light />
            <h1 className="text-3xl font-bold sm:text-5xl">Explore Russia with a Local Guide</h1>
          </div>
        </section>
      )}

      {/* Breadcrumb strip + WhatsApp CTA if configured */}
      <div className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Travel in Russia", href: "/travel-in-russia" },
              { label: "Local Guide & Travel Assistance" },
            ]}
          />
          {hasWhatsapp && (
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hello ${branding.publicBrandName}, I would like to enquire about local guide assistance in Russia.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Guide Desk
            </a>
          )}
        </div>
      </div>

      {/* Cities Available */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-2xl font-bold text-slate-900">Cities Covered</h2>
            <p className="mt-2 text-sm text-slate-600">
              Primary coverage across major tourist cities, with customised requests considered for other Russian destinations.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {cities.map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900">
                  <MapPin className="h-4 w-4 brand-accent-text" /> {c}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Languages className="h-6 w-6 brand-text" /> Verified Guide Languages
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              We advertise only languages currently supported by active local guides in our directory.
            </p>
            {verifiedLanguages.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">Language availability is currently confirmed upon enquiry.</p>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2.5">
                {verifiedLanguages.map((l) => (
                  <span key={l.id} className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900">
                    {l.name}{l.nativeName && l.nativeName !== l.name ? ` · ${l.nativeName}` : ""}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Dynamic Service Categories */}
      <section className="border-y border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Types of Guide Services</h2>
            <p className="mt-2 text-sm text-slate-600">
              Choose the style of local support that suits your itinerary — all categories are dynamically managed by our team.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const bullets = safeJsonParse<string[]>(s.highlightsJson, []);
              return (
                <div key={s.id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                  {s.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.coverImageUrl} alt={s.title} loading="lazy" className="h-40 w-full object-cover" />
                  ) : (
                    <div className="flex h-20 items-center px-6 bg-slate-900 text-white">
                      <Compass className="h-6 w-6 text-amber-300" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                    <p className="mt-2 text-sm text-slate-600">{s.shortDescription}</p>
                    {bullets.length > 0 && (
                      <ul className="mt-4 space-y-1.5 text-xs text-slate-700 flex-1">
                        {bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-600 shrink-0" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-500">
                      {s.isPrivateAvailable && <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">Private</span>}
                      {s.isGroupAvailable && <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">Group</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Private vs Group & Durations / Pricing */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <User className="h-6 w-6 brand-text" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">Private Guide Arrangements</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Dedicated local guide focused solely on you, your partner, or your family — flexible pacing, custom stops, and tailored language assistance.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Users className="h-6 w-6 brand-text" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">Group Guide Arrangements</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Coordinated guide support for travel groups, extended families, or delegations sightseeing across Moscow, Saint Petersburg, or custom cities.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Available Duration Options</h2>
          <p className="text-sm text-slate-600 mb-6">
            Select a session length from a short walk to multi-day accompaniment. Pricing is shown publicly only where fixed rates are approved; otherwise we provide a custom quotation.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {durations.map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Clock className="h-4 w-4 brand-accent-text" />
                  <span>{d.label}</span>
                </div>
                {d.durationHint && <p className="mt-1 text-xs text-slate-600">{d.durationHint}</p>}
                <p className="mt-3 text-xs font-semibold brand-text">
                  {d.showPricePublicly && d.price != null ? `${d.currency} ${d.price.toLocaleString()}` : "Request a Quote"}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* How Booking Works */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-6">How the Booking Process Works</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {bookingSteps.map((st) => (
              <div key={st.step} className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-xs font-bold brand-accent-text">STEP {st.step}</span>
                <h3 className="mt-1 text-base font-bold text-slate-900">{st.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated Guide Booking / Enquiry Form */}
      <section id="guide-booking-form" className="border-t border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Request a Local Guide</h2>
            <p className="mt-2 text-sm text-slate-600 mb-8">
              Whether you already booked a package, are currently in Russia, or are planning ahead — tell us what you need and our team will confirm availability.
            </p>
            <GuideBookingForm
              brandName={branding.publicBrandName}
              cities={cities}
              services={services}
              languages={verifiedLanguages}
              durations={durations}
              consentText={settings.privacy.consentText}
              initialMode={validMode}
              initialPackageName={params.package || ""}
              initialCity={params.city || ""}
            />
          </div>

          {faqs.length > 0 && (
            <div className="mt-14">
              <h2 className="text-2xl font-bold text-slate-900 mb-5">Frequently Asked Questions</h2>
              <FaqAccordion items={faqs} />
            </div>
          )}

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm">
            <span className="text-slate-600">Looking for a full Moscow or Saint Petersburg tour itinerary?</span>
            <Link href="/travel-in-russia/packages" className="inline-flex items-center gap-1 font-semibold brand-text hover:underline">
              Explore Travel Packages <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
