import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getBranding, getSiteSettings } from "@/lib/data";
import { getActiveLanguage } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [branding, settings] = await Promise.all([getBranding(), getSiteSettings()]);
  const siteName = branding.defaultSeoSiteName || branding.publicBrandName;
  const defaultTitle = settings.seo.defaultTitle
    ? `${siteName} — ${settings.seo.defaultTitle}`
    : `${siteName} — ${branding.tagline}`;
  const description = settings.seo.defaultDescription || branding.companyDescription;

  return {
    title: {
      default: defaultTitle,
      template: `%s | ${siteName}`,
    },
    description,
    other: {
      google: "notranslate",
    },
    metadataBase: (() => {
      try {
        return new URL(settings.seo.canonicalDomain || process.env.APP_URL || "http://localhost:3000");
      } catch {
        return new URL("http://localhost:3000");
      }
    })(),
    openGraph: {
      siteName,
      title: defaultTitle,
      description,
      type: "website",
      ...(branding.defaultOgImageUrl ? { images: [{ url: branding.defaultOgImageUrl }] } : {}),
    },
    icons: branding.faviconUrl ? { icon: branding.faviconUrl } : undefined,
    robots: settings.seo.robotsIndex ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [branding, lang] = await Promise.all([getBranding(), getActiveLanguage()]);

  const brandStyles = {
    "--brand-primary": branding.primaryColor,
    "--brand-secondary": branding.secondaryColor,
    "--brand-accent": branding.accentColor,
  } as React.CSSProperties;

  return (
    <html lang={lang} translate="no" className={`${inter.variable} ${jakarta.variable}`} style={brandStyles}>
      <body className="min-h-screen flex flex-col bg-white text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
