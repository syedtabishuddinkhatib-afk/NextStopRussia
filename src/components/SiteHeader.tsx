"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Globe, Menu, X } from "lucide-react";
import { BrandMark } from "./BrandMark";
import type { BrandingData } from "@/lib/data";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/lib/constants";
import { t } from "@/lib/i18n-shared";

export interface NavItemNode {
  id: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  children: Array<{
    id: string;
    label: string;
    url: string;
    openInNewTab: boolean;
  }>;
}

export function SiteHeader({
  branding,
  navItems,
  lang,
}: {
  branding: BrandingData;
  navItems: NavItemNode[];
  lang: LanguageCode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [langOpen, setLangOpen] = useState(false);

  async function changeLanguage(code: LanguageCode) {
    setLangOpen(false);
    await fetch("/api/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: code }),
    });
    if (typeof document !== "undefined") {
      document.documentElement.lang = code;
    }
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
        <div className="min-w-0 flex-1 xl:flex-none">
          <BrandMark branding={branding} variant="dark" lang={lang} />
        </div>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = item.url === "/" ? pathname === "/" : pathname.startsWith(item.url);
            if (item.children.length > 0) {
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(item.id)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <Link
                    href={item.url}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                      active ? "text-slate-900 bg-slate-100" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </Link>
                  {openDropdown === item.id && (
                    <div className="absolute left-0 top-full w-64 pt-1.5 z-50">
                      <div className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                        {item.children.map((child) => (
                          <Link
                            key={child.id}
                            href={child.url}
                            target={child.openInNewTab ? "_blank" : undefined}
                            rel={child.openInNewTab ? "noopener noreferrer" : undefined}
                            className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={item.id}
                href={item.url}
                target={item.openInNewTab ? "_blank" : undefined}
                rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                className={`rounded-lg px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active ? "text-slate-900 bg-slate-100" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setLangOpen((v) => !v);
              }}
              aria-label="Select language"
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 px-2 sm:px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <span className="uppercase">{lang}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-xl border border-slate-200 bg-white p-1 shadow-lg z-50">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => changeLanguage(l.code)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium ${
                      l.code === lang ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{l.nativeLabel}</span>
                    <span className="uppercase text-[10px] text-slate-400">{l.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/contact"
            className="hidden sm:inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: branding.primaryColor }}
          >
            {t(lang, "getInTouch")}
          </Link>

          <button
            type="button"
            onClick={() => {
              setLangOpen(false);
              setMobileOpen((v) => !v);
            }}
            className="xl:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 touch-manipulation cursor-pointer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden max-h-[calc(100vh-72px)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 shadow-lg">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <div key={item.id}>
                <Link
                  href={item.url}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  {item.label}
                </Link>
                {item.children.length > 0 && (
                  <div className="ml-4 border-l border-slate-200 pl-3 mb-1">
                    {item.children.map((child) => (
                      <Link
                        key={child.id}
                        href={child.url}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="mt-3 block rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-white"
              style={{ backgroundColor: branding.primaryColor }}
            >
              {t(lang, "getInTouch")}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
