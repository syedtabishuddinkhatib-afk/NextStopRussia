import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FileDown,
  Globe2,
  Mail,
  MapPin,
  Package,
  Phone,
  Clock,
  GraduationCap,
  Plane,
  CheckCircle2,
  Building2,
  ExternalLink,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getBranding, getBusinessVerticals, getSiteSettings } from "@/lib/data";
import { safeJsonParse, sanitizeHtml, sanitizeUrl } from "@/lib/security";
import { IconByName } from "./IconByName";
import { FaqAccordion } from "./FaqAccordion";
import { PRODUCT_DOMAIN_META, PARTNER_TYPES, PARTNER_VERTICALS, type LanguageCode, type ProductDomain } from "@/lib/constants";
import { getActiveLanguage, pickTranslated, t } from "@/lib/i18n";
import { localizePlaceholder } from "@/lib/i18n-shared";

interface SectionRecord {
  id: string;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  bodyHtml: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaUrl: string | null;
  contentJson: string;
  settingsJson: string;
  translationsJson?: string;
}

export async function PageSectionRenderer({ sections }: { sections: SectionRecord[] }) {
  if (sections.length === 0) return null;

  const [branding, settings, lang] = await Promise.all([
    getBranding(),
    getSiteSettings(),
    getActiveLanguage(),
  ]);

  return (
    <>
      {sections.map((section) => (
        <SingleSection
          key={section.id}
          section={section}
          branding={branding}
          settings={settings}
          lang={lang}
        />
      ))}
    </>
  );
}

async function SingleSection({
  section,
  branding,
  settings,
  lang,
}: {
  section: SectionRecord;
  branding: Awaited<ReturnType<typeof getBranding>>;
  settings: Awaited<ReturnType<typeof getSiteSettings>>;
  lang: LanguageCode;
}) {
  const content = safeJsonParse<Record<string, unknown>>(section.contentJson, {});
  const cfg = safeJsonParse<Record<string, unknown>>(section.settingsJson, {});
  const trRaw = safeJsonParse<Record<string, Record<string, unknown>>>(section.translationsJson, {});
  const trLang = lang === "en" ? {} : (trRaw[lang] ?? {});

  const sTitle = pickTranslated(section.title, section.translationsJson, lang, "title");
  const sSubtitle = pickTranslated(section.subtitle, section.translationsJson, lang, "subtitle");
  const sBody = pickTranslated(section.bodyHtml, section.translationsJson, lang, "bodyHtml");
  const sCta = pickTranslated(section.ctaLabel, section.translationsJson, lang, "ctaLabel");
  const sCta2 = pickTranslated(section.secondaryCtaLabel, section.translationsJson, lang, "secondaryCtaLabel");

  switch (section.sectionType) {
    case "hero": {
      const eyebrow =
        (typeof trLang.eyebrow === "string" && trLang.eyebrow) ||
        (typeof content.eyebrow === "string" ? content.eyebrow : branding.publicBrandName);
      const highlights = Array.isArray(trLang.highlights)
        ? (trLang.highlights as string[])
        : Array.isArray(content.highlights)
        ? (content.highlights as string[])
        : [];
      return (
        <section
          className="relative overflow-hidden text-white"
          style={{ backgroundColor: branding.primaryColor }}
        >
          {section.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={section.imageUrl}
              alt={section.imageAlt || section.title || ""}
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
          )}
          <div className="hero-grid absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-100">
                  <Globe2 className="h-3.5 w-3.5" />
                  <span>{eyebrow}</span>
                </div>
                <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-[3.35rem]">
                  {sTitle || pickTranslated(branding.tagline, branding.translationsJson, lang, "tagline")}
                </h1>
                {sSubtitle && (
                  <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                    {sSubtitle}
                  </p>
                )}
                <div className="mt-8 flex flex-wrap gap-3">
                  {sCta && section.ctaUrl && (
                    <Link
                      href={sanitizeUrl(section.ctaUrl) || "#"}
                      className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-100 transition-colors"
                    >
                      <span>{sCta}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  {sCta2 && section.secondaryCtaUrl && (
                    <Link
                      href={sanitizeUrl(section.secondaryCtaUrl) || "/contact"}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                    >
                      <span>{sCta2}</span>
                    </Link>
                  )}
                </div>
              </div>

              {highlights.length > 0 && (
                <div className="lg:col-span-4">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                      {branding.publicBrandName} {t(lang, "overviewSuffix")}
                    </p>
                    <ul className="mt-4 space-y-3.5">
                      {highlights.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-100">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-amber-300" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    case "about_intro":
    case "text_image": {
      const imageLeft = cfg.imagePosition === "left";
      return (
        <section className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className={`${section.imageUrl ? "lg:col-span-7" : "lg:col-span-10"} ${imageLeft ? "lg:order-2" : ""}`}>
                {sSubtitle && (
                  <p className="text-xs font-semibold uppercase tracking-widest brand-accent-text">
                    {sSubtitle}
                  </p>
                )}
                {sTitle && (
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {sTitle}
                  </h2>
                )}
                {sBody && (
                  <div
                    className="cms-prose mt-4 text-sm sm:text-base"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(sBody) }}
                  />
                )}
                {sCta && section.ctaUrl && (
                  <Link
                    href={sanitizeUrl(section.ctaUrl) || "/about"}
                    className="mt-6 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: branding.primaryColor }}
                  >
                    <span>{sCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
              {section.imageUrl && (
                <div className={`lg:col-span-5 ${imageLeft ? "lg:order-1" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={section.imageUrl}
                    alt={section.imageAlt || section.title || ""}
                    loading="lazy"
                    className="w-full rounded-2xl border border-slate-200 object-cover shadow-sm aspect-[4/3]"
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    case "service_cards": {
      const verticals = await getBusinessVerticals(true);
      return (
        <section id="business-verticals" className="border-y border-slate-200/70 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              {sTitle && (
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{sTitle}</h2>
              )}
              {sSubtitle && <p className="mt-2.5 text-sm sm:text-base text-slate-600">{sSubtitle}</p>}
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {verticals.map((v) => (
                <Link
                  key={v.id}
                  href={v.routePath}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all"
                >
                  {v.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={v.coverImageUrl}
                      alt={pickTranslated(v.name, v.translationsJson, lang, "name")}
                      loading="lazy"
                      className="h-44 w-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-32 items-center px-6 text-white"
                      style={{ backgroundColor: v.accentColor || branding.primaryColor }}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                        <IconByName name={v.icon} className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-slate-700">
                      {pickTranslated(v.name, v.translationsJson, lang, "name")}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                      {pickTranslated(v.shortDescription, v.translationsJson, lang, "shortDescription")}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold brand-text">
                      {t(lang, "learnMore")}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "featured_universities": {
      const universities = await prisma.university.findMany({
        where: { status: "published", isFeatured: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 6,
        include: { _count: { select: { courses: true } } },
      });
      if (universities.length === 0) return null;
      return (
        <section className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {sTitle || "Featured Universities"}
                </h2>
                {sSubtitle && <p className="mt-2 text-sm text-slate-600">{sSubtitle}</p>}
              </div>
              {sCta && section.ctaUrl && (
                <Link
                  href={sanitizeUrl(section.ctaUrl) || "/study-in-russia/universities"}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold brand-text hover:underline"
                >
                  {sCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {universities.map((u) => (
                <Link
                  key={u.id}
                  href={`/study-in-russia/universities/${u.slug}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-slate-300 hover:shadow-md transition-all"
                >
                  {u.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={u.coverImageUrl} alt={u.name} loading="lazy" className="h-40 w-full object-cover" />
                  ) : (
                    <div className="flex h-28 items-center justify-center bg-slate-100 text-slate-400">
                      <GraduationCap className="h-10 w-10" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{u.city}, {u.country}</span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{u.name}</h3>
                    <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-3">{u.shortDescription}</p>
                    <p className="mt-4 text-xs font-medium text-slate-500">
                      {u._count.courses} listed {u._count.courses === 1 ? "programme" : "programmes"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "featured_packages": {
      const packages = await prisma.travelPackage.findMany({
        where: { status: "active", isFeatured: true },
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
        take: 6,
        include: { destination: true },
      });
      if (packages.length === 0) return null;
      return (
        <section className="border-y border-slate-200/70 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {sTitle || "Featured Russia Tour Packages"}
                </h2>
                {sSubtitle && <p className="mt-2 text-sm text-slate-600">{sSubtitle}</p>}
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/contact?category=tourism"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {t(lang, "customiseTrip")}
                </Link>
                {sCta && section.ctaUrl && (
                  <Link
                    href={sanitizeUrl(section.ctaUrl) || "/travel-in-russia/packages"}
                    className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold brand-text hover:underline"
                  >
                    {sCta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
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
                    <div className="flex h-32 items-center justify-center bg-teal-50 text-teal-700/70">
                      <Plane className="h-10 w-10" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {pkg.durationText}
                      </span>
                      {pkg.destination && <span>· {pkg.destination.name}</span>}
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{pkg.title}</h3>
                    <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-3">{pkg.shortDescription}</p>
                    <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100">
                      <span className="text-xs font-semibold text-slate-700">
                        {pkg.pricingMode === "indicative" && pkg.indicativePrice
                          ? `${pkg.currency} ${pkg.indicativePrice.toLocaleString()}`
                          : t(lang, "requestQuote")}
                      </span>
                      <span className="text-xs font-semibold brand-text">{t(lang, "viewDetails")} →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "featured_products": {
      const products = await prisma.product.findMany({
        where: { status: "published", isFeatured: true },
        orderBy: [{ domain: "asc" }, { sortOrder: "asc" }],
        take: 6,
        include: { category: true },
      });
      if (products.length === 0) return null;
      return (
        <section className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {sTitle || "Featured Products"}
              </h2>
              {sSubtitle && <p className="mt-2 text-sm text-slate-600">{sSubtitle}</p>}
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => {
                const meta = PRODUCT_DOMAIN_META[p.domain as ProductDomain] ?? PRODUCT_DOMAIN_META.pharma;
                return (
                  <Link
                    key={p.id}
                    href={`${meta.basePath}/${p.slug}`}
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-slate-300 hover:shadow-md transition-all"
                  >
                    {p.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.coverImageUrl} alt={p.name} loading="lazy" className="h-44 w-full object-cover" />
                    ) : (
                      <div className="flex h-32 items-center justify-center bg-slate-100 text-slate-400">
                        <Package className="h-9 w-9" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                          {t(lang, `dom_${p.domain}`)}
                        </span>
                        {p.category && <span className="text-[11px] text-slate-400 truncate">{p.category.name}</span>}
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:underline">{p.name}</h3>
                      <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-3">{p.shortDescription}</p>
                      <span className="mt-4 text-xs font-semibold brand-text">{t(lang, "viewProductProfile")} →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "why_choose":
    case "stats": {
      const items = Array.isArray(trLang.items)
        ? (trLang.items as Array<{ title?: string; label?: string; value?: string; description?: string }>)
        : Array.isArray(content.items)
        ? (content.items as Array<{ title?: string; label?: string; value?: string; description?: string }>)
        : [];
      return (
        <section className="border-y border-slate-200/70 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              {sTitle && (
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{sTitle}</h2>
              )}
              {sSubtitle && <p className="mt-2 text-sm sm:text-base text-slate-600">{sSubtitle}</p>}
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((item, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6">
                  {item.value && (
                    <p className="text-3xl font-bold brand-text">{item.value}</p>
                  )}
                  <h3 className="mt-1 text-base font-bold text-slate-900">{item.title || item.label}</h3>
                  {item.description && (
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "enquiry_gateways": {
      const gateways = [
        { title: t(lang, "gw_edu_t"), desc: t(lang, "gw_edu_d"), href: "/contact?category=education" },
        { title: t(lang, "gw_trv_t"), desc: t(lang, "gw_trv_d"), href: "/contact?category=tourism" },
        { title: t(lang, "gw_wrk_t"), desc: t(lang, "gw_wrk_d"), href: "/workforce-solutions#enquiries" },
        { title: t(lang, "gw_phm_t"), desc: t(lang, "gw_phm_d"), href: "/contact?category=pharma_consultancy" },
        { title: t(lang, "gw_ayu_t"), desc: t(lang, "gw_ayu_d"), href: "/contact?category=ayurvedic" },
        { title: t(lang, "gw_vet_t"), desc: t(lang, "gw_vet_d"), href: "/contact?category=veterinary" },
      ];
      return (
        <section className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {sTitle || "International Business Enquiries"}
              </h2>
              {sSubtitle && <p className="mt-2 text-sm text-slate-600">{sSubtitle}</p>}
            </div>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gateways.map((g) => (
                <Link
                  key={g.title}
                  href={g.href}
                  className="group rounded-xl border border-slate-200 bg-slate-50/70 p-5 hover:border-slate-300 hover:bg-white hover:shadow-sm transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{g.title}</h3>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-slate-900" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{g.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "contact_summary": {
      const c = settings.contact;
      return (
        <section className="border-t border-slate-200 bg-slate-50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-6">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    {sTitle || t(lang, "contact")}
                  </h2>
                  {sSubtitle && <p className="mt-2 text-sm text-slate-600">{sSubtitle}</p>}
                  <Link
                    href={sanitizeUrl(section.ctaUrl) || "/contact"}
                    className="mt-6 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                    style={{ backgroundColor: branding.primaryColor }}
                  >
                    <span>{sCta || t(lang, "getInTouch")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6 text-sm text-slate-700">
                  {c.email && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <Mail className="h-3.5 w-3.5" /> {t(lang, "email")}
                      </div>
                      <p className="mt-1.5 break-all">{localizePlaceholder(c.email, lang)}</p>
                    </div>
                  )}
                  {c.phone && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <Phone className="h-3.5 w-3.5" /> {t(lang, "phone")}
                      </div>
                      <p className="mt-1.5">{localizePlaceholder(c.phone, lang)}</p>
                    </div>
                  )}
                  {c.indiaOffice && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {t(lang, "indiaOffice")}
                      </div>
                      <p className="mt-1.5">{localizePlaceholder(c.indiaOffice, lang)}</p>
                    </div>
                  )}
                  {c.russiaOffice && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {t(lang, "russiaOffice")}
                      </div>
                      <p className="mt-1.5">{localizePlaceholder(c.russiaOffice, lang)}</p>
                    </div>
                  )}
                  {c.businessHours && (
                    <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {t(lang, "businessHours")}
                      </div>
                      <p className="mt-1.5">{localizePlaceholder(c.businessHours, lang)}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "partners_showcase": {
      const partners = await prisma.partner.findMany({
        where: { isVisible: true, isFeatured: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 12,
      });
      if (partners.length === 0) return null;
      return (
        <section className="py-16 sm:py-20 bg-white border-t border-slate-200/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {sTitle || "Companies, Brands & Partners"}
                </h2>
                {sSubtitle && <p className="mt-2 text-sm text-slate-600">{sSubtitle}</p>}
              </div>
              {sCta && section.ctaUrl && (
                <Link
                  href={sanitizeUrl(section.ctaUrl) || "/partners"}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold brand-text hover:underline"
                >
                  {sCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {partners.map((p) => {
                const safeHref = p.websiteUrl ? sanitizeUrl(p.websiteUrl) : "";
                const typeLabel = PARTNER_TYPES.find((t) => t.value === p.partnerType)?.label ?? p.partnerType;
                const vertLabel = PARTNER_VERTICALS.find((v) => v.value === p.businessVertical)?.label ?? "";
                const cardInner = (
                  <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-5 hover:bg-white hover:border-slate-300 hover:shadow-sm transition-all">
                    <div className="flex h-16 items-center justify-center rounded-xl bg-white border border-slate-100 p-3">
                      {p.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.logoUrl}
                          alt={p.name}
                          loading="lazy"
                          className="max-h-10 w-auto object-contain grayscale opacity-85 group-hover:grayscale-0 group-hover:opacity-100 transition-all"
                        />
                      ) : (
                        <Building2 className="h-7 w-7 text-slate-400" />
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide">
                      <span className="rounded bg-slate-200/70 px-2 py-0.5 text-slate-700">{typeLabel}</span>
                      {vertLabel && p.businessVertical !== "all" && (
                        <span className="rounded bg-white border border-slate-200 px-2 py-0.5 text-slate-500">{vertLabel}</span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <span className="line-clamp-2">{p.name}</span>
                      {safeHref && <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                    </h3>
                    {p.country && <p className="text-[11px] text-slate-500 mt-0.5">{p.country}</p>}
                    {p.shortDescription && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-3 flex-1">
                        {p.shortDescription}
                      </p>
                    )}
                  </div>
                );
                return safeHref ? (
                  <a key={p.id} href={safeHref} target="_blank" rel="noopener noreferrer" className="group block h-full">
                    {cardInner}
                  </a>
                ) : (
                  <div key={p.id} className="group h-full">
                    {cardInner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "rich_text": {
      return (
        <section className="py-12 sm:py-16 bg-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            {sSubtitle && (
              <p className="text-xs font-semibold uppercase tracking-widest brand-accent-text">{sSubtitle}</p>
            )}
            {sTitle && (
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{sTitle}</h2>
            )}
            {sBody && (
              <div
                className="cms-prose mt-5 text-sm sm:text-base"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(sBody) }}
              />
            )}
          </div>
        </section>
      );
    }

    case "image_gallery": {
      const images = Array.isArray(content.images)
        ? (content.images as Array<{ url: string; alt?: string }>)
        : [];
      if (images.length === 0) return null;
      return (
        <section className="py-14 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {section.title && <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((img, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={img.url}
                  alt={img.alt || ""}
                  loading="lazy"
                  className="h-64 w-full rounded-xl border border-slate-200 object-cover"
                />
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "milestones": {
      const items = Array.isArray(content.items)
        ? (content.items as Array<{ year: string; title: string; description: string }>)
        : [];
      return (
        <section className="py-14 sm:py-16 bg-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            {section.title && <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>}
            {section.subtitle && <p className="mt-2 text-sm text-slate-600">{section.subtitle}</p>}
            <div className="mt-8 space-y-6 border-l-2 border-slate-200 pl-6">
              {items.map((m, i) => (
                <div key={i} className="relative">
                  <span
                    className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-white"
                    style={{ backgroundColor: branding.accentColor }}
                  />
                  <p className="text-xs font-semibold uppercase tracking-wider brand-accent-text">{m.year}</p>
                  <h3 className="mt-0.5 text-base font-bold text-slate-900">{m.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{m.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "team_grid": {
      const members = await prisma.teamMember.findMany({
        where: { isVisible: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      if (members.length === 0) return null;
      return (
        <section className="py-14 sm:py-16 bg-slate-50 border-y border-slate-200/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {section.title && <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>}
            {section.subtitle && <p className="mt-2 text-sm text-slate-600">{section.subtitle}</p>}
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m) => (
                <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-6">
                  {m.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photoUrl} alt={m.name} loading="lazy" className="h-20 w-20 rounded-full object-cover mb-4" />
                  ) : (
                    <div
                      className="mb-4 flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white"
                      style={{ backgroundColor: branding.primaryColor }}
                    >
                      {m.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <h3 className="text-base font-bold text-slate-900">{m.name}</h3>
                  <p className="text-xs font-medium brand-accent-text mt-0.5">{m.role}</p>
                  {m.department && <p className="text-xs text-slate-500 mt-0.5">{m.department}</p>}
                  {m.bio && <p className="mt-3 text-sm text-slate-600 leading-relaxed">{m.bio}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "documents": {
      const items = Array.isArray(content.items)
        ? (content.items as Array<{ title: string; url: string; note?: string }>)
        : [];
      return (
        <section className="py-14 bg-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            {section.title && <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>}
            {section.subtitle && <p className="mt-2 text-sm text-slate-600">{section.subtitle}</p>}
            <div className="mt-6 space-y-3">
              {items.map((doc, i) => (
                <a
                  key={i}
                  href={sanitizeUrl(doc.url) || "#"}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 hover:bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <FileDown className="h-5 w-5 text-slate-500" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{doc.title}</p>
                      {doc.note && <p className="text-xs text-slate-500">{doc.note}</p>}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </a>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "testimonials": {
      const testimonials = await prisma.testimonial.findMany({
        where: { isVisible: true },
        orderBy: [{ sortOrder: "asc" }],
        take: 6,
      });
      if (testimonials.length === 0) return null;
      return (
        <section className="py-16 bg-slate-50 border-y border-slate-200/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {section.title && <h2 className="text-2xl font-bold text-slate-900 mb-8">{section.title}</h2>}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((tm) => (
                <blockquote key={tm.id} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <p className="text-sm leading-relaxed text-slate-700">&ldquo;{tm.quote}&rdquo;</p>
                  <footer className="mt-4 pt-3 border-t border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">{tm.authorName}</p>
                    {(tm.authorRole || tm.company) && (
                      <p className="text-xs text-slate-500">
                        {[tm.authorRole, tm.company].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "faq_accordion": {
      const category = typeof cfg.category === "string" ? cfg.category : undefined;
      const faqs = await prisma.faq.findMany({
        where: { isVisible: true, ...(category ? { category } : {}) },
        orderBy: [{ sortOrder: "asc" }],
      });
      if (faqs.length === 0) return null;
      return (
        <section className="py-16 bg-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            {section.title && <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>}
            <FaqAccordion items={faqs} />
          </div>
        </section>
      );
    }

    case "cta": {
      return (
        <section className="py-14 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              className="rounded-2xl px-8 py-12 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between"
              style={{ backgroundColor: branding.secondaryColor }}
            >
              <div className="max-w-2xl">
                {section.title && <h2 className="text-2xl font-bold sm:text-3xl">{section.title}</h2>}
                {section.subtitle && <p className="mt-2 text-sm text-slate-200">{section.subtitle}</p>}
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                {section.ctaLabel && section.ctaUrl && (
                  <Link
                    href={sanitizeUrl(section.ctaUrl) || "/contact"}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    {section.ctaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    default:
      return null;
  }
}
