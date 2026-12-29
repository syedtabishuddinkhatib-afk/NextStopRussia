"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Save,
  ExternalLink,
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
} from "lucide-react";
import { SECTION_TYPES } from "@/lib/constants";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

interface Section {
  id: string;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  bodyHtml: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaUrl: string | null;
  contentJson: string;
  settingsJson: string;
  sortOrder: number;
  isVisible: boolean;
}

interface PageDetail {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  status: string;
  isHomepage: boolean;
  isSystem: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  sections: Section[];
}

export default function PageBuilderEditor() {
  const { id } = useParams<{ id: string }>();
  const [page, setPage] = useState<PageDetail | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [newSectionType, setNewSectionType] = useState("rich_text");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  async function load() {
    const res = await fetch(`/api/admin/pages/${id}`);
    const data = await res.json();
    setPage(data.item ?? null);
    if (!activeSectionId && data.item?.sections?.[0]) {
      setActiveSectionId(data.item.sections[0].id);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function flash(msg: string) {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  }

  async function savePageMeta() {
    if (!page) return;
    const res = await fetch(`/api/admin/pages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: page.title,
        subtitle: page.subtitle,
        status: page.status,
        seoTitle: page.seoTitle,
        seoDescription: page.seoDescription,
      }),
    });
    if (res.ok) flash("Page details & status saved.");
  }

  async function addSection() {
    const res = await fetch(`/api/admin/pages/${id}/sections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sectionType: newSectionType,
        title: `New ${SECTION_TYPES.find((s) => s.value === newSectionType)?.label || "Section"}`,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      await load();
      setActiveSectionId(data.item?.id ?? null);
      flash("Section added.");
    }
  }

  async function saveSection(sec: Section) {
    const res = await fetch(`/api/admin/pages/${id}/sections`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId: sec.id, ...sec }),
    });
    if (res.ok) {
      flash("Section saved & cache refreshed.");
      load();
    }
  }

  async function toggleVisibility(sec: Section) {
    await fetch(`/api/admin/pages/${id}/sections`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId: sec.id, isVisible: !sec.isVisible }),
    });
    load();
  }

  async function moveSection(index: number, dir: -1 | 1) {
    if (!page) return;
    const list = [...page.sections];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target]!, list[index]!];
    setPage({ ...page, sections: list });
    await fetch(`/api/admin/pages/${id}/sections`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reorder: list.map((s) => s.id) }),
    });
    flash("Sections reordered.");
  }

  async function deleteSection(sectionId: string) {
    if (!window.confirm("Remove this section from the page?")) return;
    await fetch(`/api/admin/pages/${id}/sections?sectionId=${sectionId}`, { method: "DELETE" });
    setActiveSectionId(null);
    load();
  }

  if (!page) return <div className="p-8 text-sm text-slate-500">Loading page builder...</div>;

  const activeSection = page.sections.find((s) => s.id === activeSectionId) ?? null;
  const viewPath = page.isHomepage ? "/" : page.isSystem ? `/${page.slug}` : `/pages/${page.slug}`;

  function updateActive(patch: Partial<Section>) {
    if (!page || !activeSection) return;
    setPage({
      ...page,
      sections: page.sections.map((s) => (s.id === activeSection.id ? { ...s, ...patch } : s)),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/pages" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Pages
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Page Builder: {page.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={viewPath} target="_blank" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            <ExternalLink className="h-3.5 w-3.5" /> Preview Live Page
          </Link>
          <button onClick={savePageMeta} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> Save Page &amp; SEO
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {statusMsg}
        </div>
      )}

      {/* Page Metadata & Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 gap-4 md:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Page Title</label>
          <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Status</label>
          <select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={page.status} onChange={(e) => setPage({ ...page, status: e.target.value })}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">SEO Title</label>
          <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={page.seoTitle || ""} onChange={(e) => setPage({ ...page, seoTitle: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">SEO Meta Description</label>
          <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={page.seoDescription || ""} onChange={(e) => setPage({ ...page, seoDescription: e.target.value })} />
        </div>
      </div>

      {/* Sections Builder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Add Section</h2>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" value={newSectionType} onChange={(e) => setNewSectionType(e.target.value)}>
              {SECTION_TYPES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
            <button onClick={addSection} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add Section to Page
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
            {page.sections.map((sec, idx) => (
              <div
                key={sec.id}
                onClick={() => setActiveSectionId(sec.id)}
                className={`p-3 cursor-pointer flex items-center justify-between gap-2 ${activeSectionId === sec.id ? "bg-slate-100" : "hover:bg-slate-50"}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{sec.title || sec.sectionType}</p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    {sec.sectionType} {!sec.isVisible && "· Hidden"}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => moveSection(idx, -1)} disabled={idx === 0} className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30" title="Move up">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => moveSection(idx, 1)} disabled={idx === page.sections.length - 1} className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30" title="Move down">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => toggleVisibility(sec)} className="p-1 text-slate-400 hover:text-slate-900" title="Show/Hide">
                    {sec.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button type="button" onClick={() => deleteSection(sec.id)} className="p-1 text-red-400 hover:text-red-700" title="Delete">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8">
          {!activeSection ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Select a section on the left to edit its content.
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Editing Layout</span>
                  <h2 className="text-base font-bold text-slate-900">
                    {SECTION_TYPES.find((s) => s.value === activeSection.sectionType)?.label || activeSection.sectionType}
                  </h2>
                </div>
                <button
                  onClick={() => saveSection(activeSection)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  <Save className="h-3.5 w-3.5" /> Save Section
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Heading</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeSection.title || ""} onChange={(e) => updateActive({ title: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Subheading / Supporting Text</label>
                  <textarea rows={2} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeSection.subtitle || ""} onChange={(e) => updateActive({ subtitle: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Primary Button Label</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeSection.ctaLabel || ""} onChange={(e) => updateActive({ ctaLabel: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Primary Button URL</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeSection.ctaUrl || ""} onChange={(e) => updateActive({ ctaUrl: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Secondary Button Label</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeSection.secondaryCtaLabel || ""} onChange={(e) => updateActive({ secondaryCtaLabel: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Secondary Button URL</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeSection.secondaryCtaUrl || ""} onChange={(e) => updateActive({ secondaryCtaUrl: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Section Image</label>
                  <div className="mt-1 flex gap-2">
                    <input className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs" value={activeSection.imageUrl || ""} onChange={(e) => updateActive({ imageUrl: e.target.value })} placeholder="/uploads/..." />
                    <button type="button" onClick={() => setPickerOpen(true)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium">
                      <ImageIcon className="h-3.5 w-3.5" /> Library
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Image Alternative Text (SEO &amp; Accessibility)</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" value={activeSection.imageAlt || ""} onChange={(e) => updateActive({ imageAlt: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Formatted Content</label>
                <RichTextEditor value={activeSection.bodyHtml || ""} onChange={(html) => updateActive({ bodyHtml: html })} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Structured Items Data (Optional advanced list items JSON)</label>
                <textarea
                  rows={4}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                  value={activeSection.contentJson}
                  onChange={(e) => updateActive({ contentJson: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(url, alt) => updateActive({ imageUrl: url, ...(alt && !activeSection?.imageAlt ? { imageAlt: alt } : {}) })}
        folder="pages"
      />
    </div>
  );
}
