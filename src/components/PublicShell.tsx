import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { getBranding, getNavigationTree, getSiteSettings } from "@/lib/data";
import { getActiveLanguage, pickTranslated, t } from "@/lib/i18n";

export async function PublicShell({ children }: { children: React.ReactNode }) {
  const [branding, settings, headerNav, footerBusiness, footerCompany, footerLegal, lang] =
    await Promise.all([
      getBranding(),
      getSiteSettings(),
      getNavigationTree("header"),
      getNavigationTree("footer_business"),
      getNavigationTree("footer_company"),
      getNavigationTree("footer_legal"),
      getActiveLanguage(),
    ]);

  const mapNavTree = (items: typeof headerNav) =>
    items.map((item) => ({
      id: item.id,
      label: pickTranslated(item.label, item.translationsJson, lang, "label"),
      url: item.url,
      openInNewTab: item.openInNewTab,
      children: item.children.map((child) => ({
        id: child.id,
        label: pickTranslated(child.label, child.translationsJson, lang, "label"),
        url: child.url,
        openInNewTab: child.openInNewTab,
      })),
    }));

  const mapFlat = (items: typeof footerBusiness) =>
    items.map((item) => ({
      id: item.id,
      label: pickTranslated(item.label, item.translationsJson, lang, "label"),
      url: item.url,
      openInNewTab: item.openInNewTab,
    }));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader branding={branding} navItems={mapNavTree(headerNav)} lang={lang} />
      {lang !== "en" && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-[11px] text-amber-900">
          {t(lang, "languageNotice")}
        </div>
      )}
      <main className="flex-1">{children}</main>
      <SiteFooter
        branding={branding}
        settings={settings}
        businessLinks={mapFlat(footerBusiness)}
        companyLinks={mapFlat(footerCompany)}
        legalLinks={mapFlat(footerLegal)}
        lang={lang}
      />
    </div>
  );
}
