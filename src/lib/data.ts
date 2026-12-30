import { prisma } from "./prisma";
import { safeColorHex, safeJsonParse } from "./security";

export interface BrandingData {
  publicBrandName: string;
  legalCompanyName: string;
  shortBrandName: string;
  tagline: string;
  companyDescription: string;
  primaryLogoUrl: string | null;
  lightLogoUrl: string | null;
  darkLogoUrl: string | null;
  mobileLogoUrl: string | null;
  faviconUrl: string | null;
  defaultOgImageUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  defaultSeoSiteName: string;
  translationsJson: string;
  draftJson: string | null;
  version: number;
}

const GENERIC_FALLBACK_BRANDING: BrandingData = {
  publicBrandName: "Corporate Portal",
  legalCompanyName: "Registered Legal Entity (Configure in Admin)",
  shortBrandName: "CP",
  tagline: "Connecting International Markets Through Expertise & Partnerships",
  companyDescription:
    "Configure your company description, logo, colours, and identity inside the Admin Panel under Branding & Company Identity.",
  primaryLogoUrl: null,
  lightLogoUrl: null,
  darkLogoUrl: null,
  mobileLogoUrl: null,
  faviconUrl: null,
  defaultOgImageUrl: null,
  primaryColor: "#0F2744",
  secondaryColor: "#1E3A5F",
  accentColor: "#C2410C",
  headingFont: "Plus Jakarta Sans",
  bodyFont: "Inter",
  defaultSeoSiteName: "Corporate Portal",
  translationsJson: "{}",
  draftJson: null,
  version: 1,
};

export interface SiteSettingsData {
  contact: {
    email: string;
    secondaryEmail: string;
    phone: string;
    whatsapp: string;
    indiaOffice: string;
    russiaOffice: string;
    businessHours: string;
    mapUrl: string;
  };
  social: {
    linkedin: string;
    instagram: string;
    youtube: string;
    telegram: string;
    facebook: string;
    x: string;
  };
  footer: {
    aboutSummary: string;
    copyrightText: string;
    disclaimerNote: string;
  };
  seo: {
    canonicalDomain: string;
    defaultTitle: string;
    defaultDescription: string;
    robotsIndex: boolean;
  };
  emailRouting: Record<string, string>;
  privacy: {
    retentionDays: number;
    consentText: string;
  };
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  contact: {
    email: "",
    secondaryEmail: "",
    phone: "",
    whatsapp: "",
    indiaOffice: "",
    russiaOffice: "",
    businessHours: "",
    mapUrl: "",
  },
  social: {
    linkedin: "",
    instagram: "",
    youtube: "",
    telegram: "",
    facebook: "",
    x: "",
  },
  footer: {
    aboutSummary: "",
    copyrightText: "All rights reserved.",
    disclaimerNote: "",
  },
  seo: {
    canonicalDomain: process.env.APP_URL || "http://localhost:3000",
    defaultTitle: "",
    defaultDescription: "",
    robotsIndex: true,
  },
  emailRouting: {
    default: "",
    central: "",
    education: "",
    tourism: "",
    guide_assistance: "",
    workforce_employer: "",
    workforce_worker: "",
    pharma_consultancy: "",
    pharma_supply: "",
    ayurvedic: "",
    veterinary: "",
    partnership: "",
    general: "",
  },
  privacy: {
    retentionDays: 730,
    consentText:
      "I agree to the processing of my enquiry details in accordance with the Privacy Policy so the team can respond to my request.",
  },
};

export async function getBranding(): Promise<BrandingData> {
  try {
    const row = await prisma.brandingSetting.findUnique({ where: { id: "default" } });
    if (!row) return GENERIC_FALLBACK_BRANDING;
    return {
      publicBrandName: row.publicBrandName,
      legalCompanyName: row.legalCompanyName,
      shortBrandName: row.shortBrandName,
      tagline: row.tagline,
      companyDescription: row.companyDescription,
      primaryLogoUrl: row.primaryLogoUrl,
      lightLogoUrl: row.lightLogoUrl,
      darkLogoUrl: row.darkLogoUrl,
      mobileLogoUrl: row.mobileLogoUrl,
      faviconUrl: row.faviconUrl,
      defaultOgImageUrl: row.defaultOgImageUrl,
      primaryColor: safeColorHex(row.primaryColor, "#0F2744"),
      secondaryColor: safeColorHex(row.secondaryColor, "#1E3A5F"),
      accentColor: safeColorHex(row.accentColor, "#C2410C"),
      headingFont: row.headingFont || "Plus Jakarta Sans",
      bodyFont: row.bodyFont || "Inter",
      defaultSeoSiteName: row.defaultSeoSiteName || row.publicBrandName,
      translationsJson: row.translationsJson,
      draftJson: row.draftJson,
      version: row.version,
    };
  } catch {
    return GENERIC_FALLBACK_BRANDING;
  }
}

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const rows = await prisma.siteSetting.findMany();
    const result: SiteSettingsData = JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS));
    for (const row of rows) {
      const parsed = safeJsonParse<Record<string, unknown>>(row.valueJson, {});
      if (row.key === "contact") result.contact = { ...result.contact, ...parsed };
      if (row.key === "social") result.social = { ...result.social, ...parsed };
      if (row.key === "footer") result.footer = { ...result.footer, ...parsed };
      if (row.key === "seo") result.seo = { ...result.seo, ...parsed };
      if (row.key === "emailRouting") result.emailRouting = { ...result.emailRouting, ...(parsed as Record<string, string>) };
      if (row.key === "privacy") result.privacy = { ...result.privacy, ...parsed };
    }
    return result;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getNavigationTree(location: string) {
  const items = await prisma.navigationItem.findMany({
    where: { location, isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  });
  const roots = items.filter((i) => !i.parentId);
  return roots.map((root) => ({
    ...root,
    children: items.filter((c) => c.parentId === root.id),
  }));
}

export async function getBusinessVerticals(onlyVisible = true) {
  return prisma.businessVertical.findMany({
    where: onlyVisible ? { isVisible: true } : undefined,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

export async function getPublishedPageWithSections(slugOrHomepage: { slug?: string; isHomepage?: boolean }) {
  return prisma.page.findFirst({
    where: slugOrHomepage.isHomepage
      ? { isHomepage: true, status: "published" }
      : { slug: slugOrHomepage.slug, status: "published" },
    include: {
      sections: {
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}

export function buildCanonicalUrl(path: string, settings: SiteSettingsData): string {
  const base = (settings.seo.canonicalDomain || process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
