"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Eye,
  Upload,
  Save,
  Sparkles,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

interface BrandingForm {
  publicBrandName: string;
  legalCompanyName: string;
  shortBrandName: string;
  tagline: string;
  companyDescription: string;
  primaryLogoUrl: string;
  lightLogoUrl: string;
  darkLogoUrl: string;
  mobileLogoUrl: string;
  faviconUrl: string;
  defaultOgImageUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  defaultSeoSiteName: string;
  translationsJson: string;
}

const EMPTY: BrandingForm = {
  publicBrandName: "",
  legalCompanyName: "",
  shortBrandName: "",
  tagline: "",
  companyDescription: "",
  primaryLogoUrl: "",
  lightLogoUrl: "",
  darkLogoUrl: "",
  mobileLogoUrl: "",
  faviconUrl: "",
  defaultOgImageUrl: "",
  primaryColor: "#0F2744",
  secondaryColor: "#1E3A5F",
  accentColor: "#B45309",
  headingFont: "Plus Jakarta Sans",
  bodyFont: "Inter",
  defaultSeoSiteName: "",
  translationsJson: "{}",
};

export default function BrandingAdminPage() {
  const router = useRouter();
  const [form, setForm] = useState<BrandingForm>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(1);
  const [hasDraft, setHasDraft] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pickerField, setPickerField] = useState<keyof BrandingForm | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/branding");
      const data = await res.json();
      const b = data.branding;
      if (b) {
        setVersion(b.version ?? 1);
        setHasDraft(Boolean(b.draftJson));
        const source = b.draftJson ? JSON.parse(b.draftJson) : b;
        setForm({
          publicBrandName: source.publicBrandName || "",
          legalCompanyName: source.legalCompanyName || "",
          shortBrandName: source.shortBrandName || "",
          tagline: source.tagline || "",
          companyDescription: source.companyDescription || "",
          primaryLogoUrl: source.primaryLogoUrl || "",
          lightLogoUrl: source.lightLogoUrl || "",
          darkLogoUrl: source.darkLogoUrl || "",
          mobileLogoUrl: source.mobileLogoUrl || "",
          faviconUrl: source.faviconUrl || "",
          defaultOgImageUrl: source.defaultOgImageUrl || "",
          primaryColor: source.primaryColor || "#0F2744",
          secondaryColor: source.secondaryColor || "#1E3A5F",
          accentColor: source.accentColor || "#B45309",
          headingFont: source.headingFont || "Plus Jakarta Sans",
          bodyFont: source.bodyFont || "Inter",
          defaultSeoSiteName: source.defaultSeoSiteName || "",
          translationsJson: source.translationsJson || "{}",
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(mode: "draft" | "publish" | "discard_draft") {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/branding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Could not save branding." });
        return;
      }
      setConfirmOpen(false);
      if (mode === "publish") {
        setHasDraft(false);
        setVersion(data.branding?.version ?? version + 1);
        setMsg({
          type: "ok",
          text: `Branding published (v${data.branding?.version}). Header, footer, metadata, emails, and admin panel are now updated globally.`,
        });
        router.refresh();
      } else if (mode === "draft") {
        setHasDraft(true);
        setMsg({ type: "ok", text: "Preview draft saved. Visitors still see the live branding until you publish." });
      } else {
        setHasDraft(false);
        await load();
        setMsg({ type: "ok", text: "Draft discarded. Restored live published branding." });
      }
    } finally {
      setSaving(false);
    }
  }

  const inputCls = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
  const labelCls = "block text-xs font-semibold text-slate-700";

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading branding configuration...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Branding &amp; Company Identity</h1>
          <p className="text-sm text-slate-500">
            White-label identity controls — rebrand the entire site, emails, titles, and Admin Panel without touching code. (Live Version v{version})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasDraft && (
            <button
              type="button"
              onClick={() => save("discard_draft")}
              disabled={saving}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Discard Draft
            </button>
          )}
          <button
            type="button"
            onClick={() => save("draft")}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Save className="h-3.5 w-3.5" /> Save Preview Draft
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Sparkles className="h-3.5 w-3.5" /> Publish Branding Changes
          </button>
        </div>
      </div>

      {hasDraft && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          You are editing an unpublished preview draft. Public visitors continue to see the live published identity until you click <strong>Publish Branding Changes</strong>.
        </div>
      )}

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            msg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Form Controls */}
        <div className="xl:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">1. Company Names &amp; Messaging</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Public Brand Name</label>
                <input className={inputCls} value={form.publicBrandName} onChange={(e) => setForm({ ...form, publicBrandName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Short Brand Name / Monogram</label>
                <input className={inputCls} maxLength={16} value={form.shortBrandName} onChange={(e) => setForm({ ...form, shortBrandName: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Legal Registered Company Name (stored separately)</label>
                <input className={inputCls} value={form.legalCompanyName} onChange={(e) => setForm({ ...form, legalCompanyName: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Default SEO Site Name</label>
                <input className={inputCls} value={form.defaultSeoSiteName} onChange={(e) => setForm({ ...form, defaultSeoSiteName: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Website Tagline</label>
                <input className={inputCls} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Company Description</label>
                <textarea rows={3} className={inputCls} value={form.companyDescription} onChange={(e) => setForm({ ...form, companyDescription: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">2. Logos, Favicon &amp; Social Sharing Image</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  ["primaryLogoUrl", "Primary Logo"],
                  ["lightLogoUrl", "Light / White Logo (Dark BG)"],
                  ["darkLogoUrl", "Dark Logo (Light BG)"],
                  ["mobileLogoUrl", "Mobile Logo"],
                  ["faviconUrl", "Favicon"],
                  ["defaultOgImageUrl", "Default Social Sharing Image (OG)"],
                ] as Array<[keyof BrandingForm, string]>
              ).map(([field, label]) => (
                <div key={field}>
                  <label className={labelCls}>{label}</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      value={form[field]}
                      placeholder="Select from library or paste URL"
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setPickerField(field)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium hover:bg-slate-50"
                    >
                      <Upload className="h-3.5 w-3.5" /> Pick
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">3. Brand Palette &amp; Typography</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {(
                [
                  ["primaryColor", "Primary Brand Colour"],
                  ["secondaryColor", "Secondary Colour"],
                  ["accentColor", "Accent Colour"],
                ] as Array<[keyof BrandingForm, string]>
              ).map(([field, label]) => (
                <div key={field}>
                  <label className={labelCls}>{label}</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(form[field]) ? form[field] : "#0F2744"}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                      className="h-9 w-11 rounded border border-slate-300 p-0.5 cursor-pointer"
                    />
                    <input
                      className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono"
                      value={form[field]}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Heading Font</label>
                <select className={inputCls} value={form.headingFont} onChange={(e) => setForm({ ...form, headingFont: e.target.value })}>
                  <option>Plus Jakarta Sans</option>
                  <option>Inter</option>
                  <option>Georgia</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Body Font</label>
                <select className={inputCls} value={form.bodyFont} onChange={(e) => setForm({ ...form, bodyFont: e.target.value })}>
                  <option>Inter</option>
                  <option>Plus Jakarta Sans</option>
                  <option>system-ui</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-start gap-2.5 text-xs text-slate-600">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
            <span>
              <strong>Rebranding Safety:</strong> Changing the display brand name will never break URLs, database relationships, products, universities, packages, enquiries, or admin accounts. Canonical domain and email routing are configured separately in Site Settings.
            </span>
          </div>
        </div>

        {/* Live Preview */}
        <div className="xl:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700">
              <Eye className="h-4 w-4" />
              Live Identity Preview (Header · Hero · Footer · Admin)
            </div>

            {/* Preview Header */}
            <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                {form.darkLogoUrl || form.primaryLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.darkLogoUrl || form.primaryLogoUrl} alt="" className="h-6 w-auto object-contain" />
                ) : (
                  <>
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-md text-[10px] font-bold text-white"
                      style={{ backgroundColor: form.primaryColor }}
                    >
                      {form.shortBrandName.slice(0, 3).toUpperCase() || "BR"}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{form.publicBrandName || "Brand Name"}</span>
                  </>
                )}
              </div>
              <span
                className="rounded px-2.5 py-1 text-[10px] font-semibold text-white"
                style={{ backgroundColor: form.primaryColor }}
              >
                Get in Touch
              </span>
            </div>

            {/* Preview Hero */}
            <div className="px-5 py-8 text-white" style={{ backgroundColor: form.primaryColor }}>
              <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium">
                {form.publicBrandName || "Brand Name"}
              </span>
              <h3 className="mt-3 text-lg font-bold leading-snug">{form.tagline || "Your corporate tagline"}</h3>
              <p className="mt-2 text-[11px] text-slate-200 line-clamp-3">{form.companyDescription}</p>
              <span
                className="mt-4 inline-block rounded px-3 py-1.5 text-[10px] font-semibold text-white"
                style={{ backgroundColor: form.accentColor }}
              >
                Explore Our Services
              </span>
            </div>

            {/* Preview Admin Bar */}
            <div className="bg-slate-950 px-4 py-2.5 flex items-center gap-2 text-white">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: form.accentColor }} />
              <span className="text-[11px] font-medium">{form.publicBrandName || "Brand Name"} Admin Panel</span>
            </div>

            {/* Preview Footer */}
            <div className="px-4 py-4 text-[11px] text-slate-200" style={{ backgroundColor: form.secondaryColor }}>
              <p className="font-semibold text-white">{form.publicBrandName}</p>
              <p className="mt-1 text-slate-300 text-[10px]">
                © {new Date().getFullYear()} {form.legalCompanyName}. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Confirm Branding Publication</h3>
            <p className="mt-2 text-sm text-slate-600">
              Publish <strong>{form.publicBrandName}</strong> across the public header, homepage, footer, metadata, email acknowledgements, and Admin Panel right now?
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700">
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => save("publish")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Yes, Publish Live
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        onSelect={(url) => {
          if (pickerField) setForm((prev) => ({ ...prev, [pickerField]: url }));
        }}
        folder="branding"
      />
    </div>
  );
}
