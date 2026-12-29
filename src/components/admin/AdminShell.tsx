"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Palette,
  FileText,
  Layers,
  GraduationCap,
  BookOpen,
  Plane,
  MapPin,
  Compass,
  Languages,
  Clock,
  UserCheck,
  HardHat,
  FlaskConical,
  Leaf,
  Stethoscope,
  Inbox,
  Image as ImageIcon,
  HelpCircle,
  MessageSquareQuote,
  Users,
  Handshake,
  Newspaper,
  Menu,
  X,
  Settings,
  Shield,
  ClipboardList,
  Navigation,
  ExternalLink,
  LogOut,
  KeyRound,
} from "lucide-react";
import { hasPermission, PERMISSIONS, type Permission } from "@/lib/permissions";
import type { BrandingData } from "@/lib/data";
import type { AuthenticatedUser } from "@/lib/auth";

interface NavGroup {
  title: string;
  items: Array<{
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    permission: Permission;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: PERMISSIONS.VIEW_DASHBOARD },
      { label: "Enquiries", href: "/admin/enquiries", icon: Inbox, permission: PERMISSIONS.MANAGE_ENQUIRIES },
    ],
  },
  {
    title: "Brand & Content",
    items: [
      { label: "Branding & Identity", href: "/admin/branding", icon: Palette, permission: PERMISSIONS.MANAGE_BRANDING },
      { label: "Website Pages & Builder", href: "/admin/pages", icon: FileText, permission: PERMISSIONS.MANAGE_PAGES },
      { label: "Business Verticals", href: "/admin/verticals", icon: Layers, permission: PERMISSIONS.MANAGE_PAGES },
      { label: "Navigation & Footer", href: "/admin/navigation", icon: Navigation, permission: PERMISSIONS.MANAGE_NAVIGATION },
      { label: "Media Library", href: "/admin/media", icon: ImageIcon, permission: PERMISSIONS.MANAGE_MEDIA },
      { label: "News & Announcements", href: "/admin/news", icon: Newspaper, permission: PERMISSIONS.MANAGE_BLOG },
      { label: "Team Profiles", href: "/admin/team", icon: Users, permission: PERMISSIONS.MANAGE_PAGES },
      { label: "Partners & Brands", href: "/admin/partners", icon: Handshake, permission: PERMISSIONS.MANAGE_PAGES },
      { label: "FAQs", href: "/admin/faqs", icon: HelpCircle, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Testimonials", href: "/admin/testimonials", icon: MessageSquareQuote, permission: PERMISSIONS.MANAGE_PAGES },
    ],
  },
  {
    title: "Business Catalogues",
    items: [
      { label: "Universities", href: "/admin/universities", icon: GraduationCap, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Courses", href: "/admin/courses", icon: BookOpen, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Destinations", href: "/admin/destinations", icon: MapPin, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Travel Packages", href: "/admin/travel-packages", icon: Plane, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Guide Services", href: "/admin/guides/services", icon: Compass, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Guide Languages", href: "/admin/guides/languages", icon: Languages, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Guide Durations & Pricing", href: "/admin/guides/durations", icon: Clock, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Guide Profiles", href: "/admin/guides/profiles", icon: UserCheck, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Workforce Categories", href: "/admin/workforce", icon: HardHat, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Pharma Products", href: "/admin/products/pharma", icon: FlaskConical, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Herbals(Ayurvedic)", href: "/admin/products/ayurvedic", icon: Leaf, permission: PERMISSIONS.MANAGE_CATALOGS },
      { label: "Veterinary Products", href: "/admin/products/veterinary", icon: Stethoscope, permission: PERMISSIONS.MANAGE_CATALOGS },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Site Settings & SEO", href: "/admin/settings", icon: Settings, permission: PERMISSIONS.MANAGE_SETTINGS },
      { label: "Users & Roles", href: "/admin/users", icon: Shield, permission: PERMISSIONS.MANAGE_USERS },
      { label: "Activity Logs", href: "/admin/audit-logs", icon: ClipboardList, permission: PERMISSIONS.VIEW_AUDIT_LOGS },
    ],
  },
];

export function AdminShell({
  branding,
  user,
  children,
}: {
  branding: BrandingData;
  user: AuthenticatedUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-slate-800 px-4">
        <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
          {branding.lightLogoUrl || branding.primaryLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.lightLogoUrl || branding.primaryLogoUrl || ""}
              alt={branding.publicBrandName}
              className="h-7 w-auto max-w-[140px] object-contain"
            />
          ) : (
            <>
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: branding.accentColor }}
              >
                {branding.shortBrandName.slice(0, 3).toUpperCase()}
              </span>
              <span className="truncate text-sm font-semibold text-white">
                {branding.publicBrandName}
              </span>
            </>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded p-1 text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => hasPermission(user.permissions, i.permission));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? "bg-white/12 text-white"
                          : "text-slate-400 hover:bg-white/6 hover:text-slate-100"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3 space-y-1">
        <Link
          href="/admin/change-password"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/6 hover:text-white"
        >
          <KeyRound className="h-3.5 w-3.5" />
          Change Password
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-red-300 hover:bg-red-950/50 hover:text-red-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {branding.publicBrandName} Admin Panel
              </p>
              <p className="text-[11px] text-slate-500 truncate">{user.roleName}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              View Website <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <div className="text-right hidden md:block">
              <p className="text-xs font-semibold text-slate-900">{user.name}</p>
              <p className="text-[11px] text-slate-500">{user.email}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
