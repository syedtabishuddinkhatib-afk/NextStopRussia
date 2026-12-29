"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, FileText, Trash2, Edit3, ExternalLink } from "lucide-react";

interface PageRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  isSystem: boolean;
  isHomepage: boolean;
  updatedAt: string;
  _count: { sections: number };
}

export default function AdminPagesListPage() {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/pages");
    const data = await res.json();
    setPages(data.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function createPage(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, slug, status: "draft" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create page.");
      return;
    }
    setShowCreate(false);
    setTitle("");
    setSlug("");
    await load();
  }

  async function deletePage(page: PageRow) {
    if (!window.confirm(`Delete page "${page.title}" and all its sections?`)) return;
    const res = await fetch(`/api/admin/pages/${page.id}`, { method: "DELETE" });
    if (res.ok) load();
    else {
      const data = await res.json();
      alert(data.error || "Could not delete page.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Website Pages &amp; Page Builder</h1>
          <p className="text-sm text-slate-500">Create custom pages, manage Homepage &amp; About Us sections, edit SEO metadata, and publish changes.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" /> Create New Page
        </button>
      </div>

      {showCreate && (
        <form onSubmit={createPage} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">New CMS Page</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Page Title</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g., Global Partnerships" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">URL Slug (optional)</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="global-partnerships" />
            </div>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Create Draft Page</button>
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading pages...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Page Title</th>
                  <th className="px-4 py-3">URL Path</th>
                  <th className="px-4 py-3">Sections</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.map((p) => {
                  const viewPath = p.isHomepage ? "/" : p.isSystem ? `/${p.slug}` : `/pages/${p.slug}`;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          <FileText className="h-4 w-4 text-slate-400" />
                          {p.title}
                          {p.isHomepage && <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">Homepage</span>}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">{viewPath}</td>
                      <td className="px-4 py-3.5 text-slate-600">{p._count.sections}</td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${p.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">{new Date(p.updatedAt).toLocaleDateString("en-GB")}</td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <Link href={`/admin/pages/${p.id}`} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800">
                          <Edit3 className="h-3 w-3" /> Edit Sections
                        </Link>
                        {p.status === "published" && (
                          <Link href={viewPath} target="_blank" className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-slate-50">
                            <ExternalLink className="h-3 w-3" /> View
                          </Link>
                        )}
                        {!p.isSystem && (
                          <button type="button" onClick={() => deletePage(p)} className="inline-flex items-center rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50" title="Delete page">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
