import { cookies } from "next/headers";
import type { LanguageCode } from "./constants";
import { safeJsonParse } from "./security";
import { LANG_COOKIE, isSupportedLang, t, UI_LABELS } from "./i18n-shared";

export { LANG_COOKIE, isSupportedLang, t, UI_LABELS };

export async function getActiveLanguage(): Promise<LanguageCode> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(LANG_COOKIE)?.value;
    return isSupportedLang(raw) ? raw : "en";
  } catch {
    return "en";
  }
}

export function pickTranslated(
  defaultText: string | null | undefined,
  translationsJson: string | null | undefined,
  lang: LanguageCode,
  field: string
): string {
  const base = defaultText ?? "";
  if (lang === "en" || !translationsJson) return base;
  const map = safeJsonParse<Record<string, Record<string, string>>>(translationsJson, {});
  const translated = map[lang]?.[field];
  return translated && translated.trim().length > 0 ? translated : base;
}
