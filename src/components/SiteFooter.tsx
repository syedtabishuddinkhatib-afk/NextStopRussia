import Link from "next/link";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { BrandMark } from "./BrandMark";
import type { BrandingData, SiteSettingsData } from "@/lib/data";
import type { LanguageCode } from "@/lib/constants";
import { localizePlaceholder, t } from "@/lib/i18n-shared";
import { pickTranslated } from "@/lib/i18n";

interface FooterLink {
  id: string;
  label: string;
  url: string;
  openInNewTab: boolean;
}

export function SiteFooter({
  branding,
  settings,
  businessLinks,
  companyLinks,
  legalLinks,
  lang,
}: {
  branding: BrandingData;
  settings: SiteSettingsData;
  businessLinks: FooterLink[];
  companyLinks: FooterLink[];
  legalLinks: FooterLink[];
  lang: LanguageCode;
}) {
  const year = new Date().getFullYear();
  const socialEntries = Object.entries(settings.social).filter(([, url]) => url && url.trim().length > 0);
  const contact = settings.contact;
  const isPlaceholder = (v: string) => !v || v.includes("[placeholder");

  const displayBrandName = pickTranslated(branding.publicBrandName, branding.translationsJson, lang, "publicBrandName");
  const aboutText =
    lang === "en"
      ? settings.footer.aboutSummary || branding.companyDescription
      : pickTranslated(branding.companyDescription, branding.translationsJson, lang, "companyDescription");
  const legalName = localizePlaceholder(branding.legalCompanyName, lang);
  const disclaimerText =
    lang === "en" ? settings.footer.disclaimerNote : t(lang, "footerDisclaimer");

  return (
    <footer className="mt-auto text-slate-200" style={{ backgroundColor: branding.primaryColor }}>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <BrandMark branding={branding} variant="light" lang={lang} />
            <p className="mt-4 text-sm leading-relaxed text-slate-300">{aboutText}</p>
            {socialEntries.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socialEntries.map(([name, url]) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium capitalize text-white hover:bg-white/20 transition-colors"
                  >
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Business Verticals */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">
              {t(lang, "businessVerticals")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {businessLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.url} className="text-slate-300 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links & Legal */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">
              {t(lang, "quickLinks")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {companyLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.url} className="text-slate-300 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            {legalLinks.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-semibold uppercase tracking-wider text-white/90">
                  {t(lang, "legal")}
                </h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {legalLinks.map((link) => (
                    <li key={link.id}>
                      <Link href={link.url} className="text-slate-300 hover:text-white transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Contact Column */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">
              {t(lang, "contact")}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              {contact.email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 mt-0.5 shrink-0 text-white/70" />
                  {isPlaceholder(contact.email) ? (
                    <span className="text-slate-300/80">{localizePlaceholder(contact.email, lang)}</span>
                  ) : (
                    <a href={`mailto:${contact.email}`} className="hover:text-white transition-colors">
                      {contact.email}
                    </a>
                  )}
                </li>
              )}
              {contact.phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 mt-0.5 shrink-0 text-white/70" />
                  <span>{localizePlaceholder(contact.phone, lang)}</span>
                </li>
              )}
              {contact.indiaOffice && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-white/70" />
                  <span>
                    <strong className="text-white/90 font-medium">{t(lang, "india")}:</strong>{" "}
                    {localizePlaceholder(contact.indiaOffice, lang)}
                  </span>
                </li>
              )}
              {contact.russiaOffice && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-white/70" />
                  <span>
                    <strong className="text-white/90 font-medium">{t(lang, "russia")}:</strong>{" "}
                    {localizePlaceholder(contact.russiaOffice, lang)}
                  </span>
                </li>
              )}
              {contact.businessHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 mt-0.5 shrink-0 text-white/70" />
                  <span>{localizePlaceholder(contact.businessHours, lang)}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {disclaimerText && (
          <div className="mt-10 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-300">
            {disclaimerText}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {legalName}.{" "}
            {lang === "en" ? settings.footer.copyrightText || t(lang, "allRightsReserved") : t(lang, "allRightsReserved")}
          </p>
          <p className="text-slate-400">{displayBrandName}</p>
        </div>
      </div>
    </footer>
  );
}
