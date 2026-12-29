import { NextResponse } from "next/server";
import { LANG_COOKIE, isSupportedLang } from "@/lib/i18n-shared";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const lang = typeof body?.lang === "string" ? body.lang : "en";
  if (!isSupportedLang(lang)) {
    return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true, lang });
  res.cookies.set(LANG_COOKIE, lang, {
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
    sameSite: "lax",
    httpOnly: false,
  });
  return res;
}
