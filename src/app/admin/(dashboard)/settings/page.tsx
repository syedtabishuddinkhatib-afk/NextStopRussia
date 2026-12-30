"use client";

import { useEffect, useState } from "react";
import { Save, CheckCircle2, Mail, ShieldCheck, AlertTriangle } from "lucide-react";
import { ENQUIRY_CATEGORIES } from "@/lib/constants";
import type { SiteSettingsData } from "@/lib/data";

export default function SettingsAdminPage() {
  const [settings, setSettings] = useState<SiteSettingsData | null>(null);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [emailMode, setEmailMode] = useState<"smtp" | "test" | "log">("log");
  const [testRecipientConfigured, setTestRecipientConfigured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => {
        setSettings(d.settings);
        setSmtpConfigured(Boolean(d.smtpConfigured));
        if (d.emailMode) setEmailMode(d.emailMode);
        setTestRecipientConfigured(Boolean(d.testRecipientConfigured));
      })
      .catch(() => {
        setErrorMsg("Unable to load settings. Please refresh the page and try again.");
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings || saving) return;
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(
          data?.error ||
            `Failed to save settings (HTTP ${res.status}). Your entered values were preserved.`
        );
        return;
      }
      if (data?.settings) setSettings(data.settings);
      setSavedMsg("All settings saved and public website updated.");
    } catch {
      setErrorMsg("Network error while saving settings. Your entered values were preserved — please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="p-8 text-sm text-slate-500">Loading settings...</div>;

  const inputCls = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs";
  const labelCls = "block text-xs font-semibold text-slate-700";

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Site Settings, Contact &amp; SEO</h1>
          <p className="text-sm text-slate-500">Configure contact details, vertical email routing, social links, canonical domain, SEO defaults, and privacy settings.</p>
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60 disabled:cursor-not-allowed">
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save All Settings"}
        </button>
      </div>

      {savedMsg && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {savedMsg}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* Contact Info */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Contact Information &amp; Offices</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className={labelCls}>Primary Email</label><input className={inputCls} value={settings.contact.email} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, email: e.target.value } })} /></div>
          <div><label className={labelCls}>Secondary Email</label><input className={inputCls} value={settings.contact.secondaryEmail} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, secondaryEmail: e.target.value } })} /></div>
          <div><label className={labelCls}>Phone Number</label><input className={inputCls} value={settings.contact.phone} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, phone: e.target.value } })} /></div>
          <div><label className={labelCls}>WhatsApp</label><input className={inputCls} value={settings.contact.whatsapp} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, whatsapp: e.target.value } })} /></div>
          <div><label className={labelCls}>India Office Address</label><textarea rows={2} className={inputCls} value={settings.contact.indiaOffice} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, indiaOffice: e.target.value } })} /></div>
          <div><label className={labelCls}>Russia Office Address</label><textarea rows={2} className={inputCls} value={settings.contact.russiaOffice} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, russiaOffice: e.target.value } })} /></div>
          <div><label className={labelCls}>Business Hours</label><input className={inputCls} value={settings.contact.businessHours} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, businessHours: e.target.value } })} /></div>
          <div><label className={labelCls}>Office Map URL</label><input className={inputCls} value={settings.contact.mapUrl} onChange={(e) => setSettings({ ...settings, contact: { ...settings.contact, mapUrl: e.target.value } })} /></div>
        </div>
      </div>

      {/* Email Routing */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><Mail className="h-4 w-4" /> Business-Specific Enquiry Email Routing</h2>
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${emailMode === "smtp" ? "bg-emerald-50 text-emerald-700" : emailMode === "test" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-800"}`}>
            {smtpConfigured ? <ShieldCheck className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
            {emailMode === "smtp"
              ? "SMTP Live (env)"
              : emailMode === "test"
              ? "Safe Test Mode (diverted to EMAIL_TEST_RECIPIENT)"
              : "Log-Only Mode (no emails sent, PII redacted)"}
          </span>
        </div>
        <p className="text-xs text-slate-500">SMTP credentials remain strictly in server-side environment variables and are never shown in the browser.</p>
        {emailMode === "test" && !testRecipientConfigured && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <strong>Test-mode recipient missing:</strong> Email delivery is currently in safe test mode, so notifications cannot be delivered until a test recipient is configured in the server environment. No customer emails will be sent.
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
          <div>
            <label className={labelCls}>Central Administrator Copy</label>
            <p className="text-[11px] text-slate-500 mt-0.5">Receives an additional copy of enquiries across all business categories (added to the deduplicated internal recipient list).</p>
            <input
              type="email"
              placeholder="Optional oversight email address"
              className={inputCls}
              value={settings.emailRouting.central || ""}
              onChange={(e) => setSettings({ ...settings, emailRouting: { ...settings.emailRouting, central: e.target.value } })}
            />
          </div>
          <div>
            <label className={labelCls}>Default Fallback Recipient</label>
            <p className="text-[11px] text-slate-500 mt-0.5">Used when a business-specific route below is left blank (falls back further to Contact Primary Email).</p>
            <input
              type="email"
              placeholder="Uses Contact Primary Email if blank"
              className={inputCls}
              value={settings.emailRouting.default || ""}
              onChange={(e) => setSettings({ ...settings, emailRouting: { ...settings.emailRouting, default: e.target.value } })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ENQUIRY_CATEGORIES.map((c) => (
            <div key={c.value}>
              <label className={labelCls}>{c.label}</label>
              <input
                type="email"
                placeholder="Uses default if blank"
                className={inputCls}
                value={settings.emailRouting[c.value] || ""}
                onChange={(e) => setSettings({ ...settings, emailRouting: { ...settings.emailRouting, [c.value]: e.target.value } })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Social Links */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Social Media Links</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(Object.keys(settings.social) as Array<keyof typeof settings.social>).map((k) => (
            <div key={k}>
              <label className={`${labelCls} capitalize`}>{k}</label>
              <input className={inputCls} placeholder="https://..." value={settings.social[k]} onChange={(e) => setSettings({ ...settings, social: { ...settings.social, [k]: e.target.value } })} />
            </div>
          ))}
        </div>
      </div>

      {/* SEO & Canonical */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">SEO, Canonical Domain &amp; Footer</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className={labelCls}>Canonical Site Domain</label><input className={inputCls} value={settings.seo.canonicalDomain} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, canonicalDomain: e.target.value } })} /></div>
          <div><label className={labelCls}>Default Title Suffix</label><input className={inputCls} value={settings.seo.defaultTitle} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, defaultTitle: e.target.value } })} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>Default Meta Description</label><textarea rows={2} className={inputCls} value={settings.seo.defaultDescription} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, defaultDescription: e.target.value } })} /></div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input id="robots-idx" type="checkbox" checked={settings.seo.robotsIndex} onChange={(e) => setSettings({ ...settings, seo: { ...settings.seo, robotsIndex: e.target.checked } })} />
            <label htmlFor="robots-idx" className="text-xs font-medium text-slate-700">Allow search engines to index public pages (robots.txt)</label>
          </div>
          <div className="sm:col-span-2"><label className={labelCls}>Footer About Summary</label><textarea rows={2} className={inputCls} value={settings.footer.aboutSummary} onChange={(e) => setSettings({ ...settings, footer: { ...settings.footer, aboutSummary: e.target.value } })} /></div>
          <div><label className={labelCls}>Copyright Suffix</label><input className={inputCls} value={settings.footer.copyrightText} onChange={(e) => setSettings({ ...settings, footer: { ...settings.footer, copyrightText: e.target.value } })} /></div>
          <div><label className={labelCls}>Enquiry Data Retention (Days)</label><input type="number" className={inputCls} value={settings.privacy.retentionDays} onChange={(e) => setSettings({ ...settings, privacy: { ...settings.privacy, retentionDays: Number(e.target.value) } })} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>Footer Disclaimer Note</label><textarea rows={2} className={inputCls} value={settings.footer.disclaimerNote} onChange={(e) => setSettings({ ...settings, footer: { ...settings.footer, disclaimerNote: e.target.value } })} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>Privacy Consent Checkbox Text</label><textarea rows={2} className={inputCls} value={settings.privacy.consentText} onChange={(e) => setSettings({ ...settings, privacy: { ...settings.privacy, consentText: e.target.value } })} /></div>
        </div>
      </div>
    </form>
  );
}
