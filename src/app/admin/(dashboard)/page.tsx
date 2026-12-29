import Link from "next/link";
import { Inbox, Clock, Package, Plane, GraduationCap, ArrowRight, FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getEnquiryCategoryLabel, getEnquiryStatusMeta } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalEnquiries,
    newEnquiries,
    pendingEnquiries,
    publishedProducts,
    activePackages,
    universities,
    byCategory,
    recentEnquiries,
    recentPages,
    recentLogs,
  ] = await Promise.all([
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "new" } }),
    prisma.enquiry.count({ where: { status: { in: ["in_progress", "contacted", "follow_up"] } } }),
    prisma.product.count({ where: { status: "published" } }),
    prisma.travelPackage.count({ where: { status: "active" } }),
    prisma.university.count({ where: { status: "published" } }),
    prisma.enquiry.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.page.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: { select: { name: true } } } }),
  ]);

  const kpis = [
    { label: "Total Enquiries", value: totalEnquiries, icon: Inbox, color: "bg-slate-900" },
    { label: "New Enquiries", value: newEnquiries, icon: Inbox, color: "bg-blue-600" },
    { label: "Pending Follow-up", value: pendingEnquiries, icon: Clock, color: "bg-amber-600" },
    { label: "Published Products", value: publishedProducts, icon: Package, color: "bg-emerald-600" },
    { label: "Active Tour Packages", value: activePackages, icon: Plane, color: "bg-teal-600" },
    { label: "Universities Listed", value: universities, icon: GraduationCap, color: "bg-indigo-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Executive Dashboard</h1>
          <p className="text-sm text-slate-500">Live overview of enquiries, catalogues, pages, and recent activity.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/branding" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Branding &amp; Identity
          </Link>
          <Link href="/admin/enquiries" className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800">
            Manage Enquiries
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-white ${k.color}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{k.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{k.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Enquiries */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Recently Received Enquiries</h2>
            <Link href="/admin/enquiries" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No enquiries received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-4 py-3">Sender</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentEnquiries.map((e) => {
                    const statusMeta = getEnquiryStatusMeta(e.status);
                    return (
                      <tr key={e.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                          <Link href={`/admin/enquiries?open=${e.id}`} className="hover:underline">
                            {e.referenceCode}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{e.fullName}</div>
                          <div className="text-slate-500">{e.email}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{getEnquiryCategoryLabel(e.category)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}>
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{new Date(e.createdAt).toLocaleDateString("en-GB")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Enquiries by Business Vertical */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Enquiries by Business Category</h2>
          {byCategory.length === 0 ? (
            <p className="text-xs text-slate-500">Breakdown will appear once enquiries arrive.</p>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {byCategory.map((c) => (
                <li key={c.category} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-slate-700 truncate">{getEnquiryCategoryLabel(c.category)}</span>
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-semibold text-white">{c._count._all}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Recently Modified Pages</h2>
          <ul className="divide-y divide-slate-100 text-xs">
            {recentPages.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <Link href={`/admin/pages/${p.id}`} className="inline-flex items-center gap-2 font-medium text-slate-800 hover:underline">
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  {p.title}
                </Link>
                <span className="capitalize text-slate-500">{p.status} · {new Date(p.updatedAt).toLocaleDateString("en-GB")}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Recent Administrative Activity</h2>
          <ul className="divide-y divide-slate-100 text-xs">
            {recentLogs.map((l) => (
              <li key={l.id} className="py-2.5">
                <p className="font-medium text-slate-800">{l.summary}</p>
                <p className="text-slate-500 mt-0.5">
                  {l.user?.name || "System"} · {new Date(l.createdAt).toLocaleString("en-GB")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
