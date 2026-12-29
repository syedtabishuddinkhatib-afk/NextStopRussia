import Link from "next/link";
import type { BrandingData } from "@/lib/data";
import type { LanguageCode } from "@/lib/constants";

function resolveBrandName(branding: Pick<BrandingData, "publicBrandName" | "translationsJson">, lang: LanguageCode): string {
  if (lang === "en" || !branding.translationsJson) return branding.publicBrandName;
  try {
    const map = JSON.parse(branding.translationsJson) as Record<string, { publicBrandName?: string }>;
    const val = map[lang]?.publicBrandName?.trim();
    return val || branding.publicBrandName;
  } catch {
    return branding.publicBrandName;
  }
}

export function BrandMark({
  branding,
  variant = "dark",
  href = "/",
  compact = false,
  lang = "en",
}: {
  branding: Pick<
    BrandingData,
    "publicBrandName" | "shortBrandName" | "primaryLogoUrl" | "lightLogoUrl" | "darkLogoUrl" | "mobileLogoUrl" | "primaryColor" | "accentColor" | "translationsJson"
  >;
  variant?: "dark" | "light";
  href?: string;
  compact?: boolean;
  lang?: LanguageCode;
}) {
  const displayName = resolveBrandName(branding, lang);
  const logoSrc =
    variant === "light"
      ? branding.lightLogoUrl || branding.primaryLogoUrl
      : branding.darkLogoUrl || branding.primaryLogoUrl;

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 min-w-0 max-w-full group focus-visible:rounded-md">
      {logoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt={displayName}
          className={compact ? "h-8 w-auto max-w-[140px] object-contain" : "h-9 w-auto max-w-[160px] sm:max-w-[180px] object-contain"}
        />
      ) : (
        <>
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-lg font-bold tracking-tight transition-transform group-hover:scale-[1.03] ${
              compact ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm"
            } ${variant === "light" ? "bg-white text-slate-900" : "text-white"}`}
            style={variant === "dark" ? { backgroundColor: branding.primaryColor } : undefined}
          >
            {branding.shortBrandName.slice(0, 3).toUpperCase()}
          </span>
          <span
            className={`font-semibold tracking-tight truncate ${compact ? "text-base" : "text-[15px] sm:text-lg"} ${
              variant === "light" ? "text-white" : "text-slate-900"
            }`}
          >
            {displayName}
          </span>
        </>
      )}
    </Link>
  );
}
