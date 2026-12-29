"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, Loader2, Send } from "lucide-react";
import { ENQUIRY_CATEGORIES } from "@/lib/constants";

export function EnquiryForm({
  defaultCategory = "general",
  lockCategory = false,
  prefillSubject = "",
  relatedEntityType,
  relatedEntityId,
  prefillPayload = {},
  consentText = "I agree to the processing of my enquiry details in accordance with the Privacy Policy so the team can respond to my request.",
  submitLabel = "Submit Enquiry",
  compact = false,
}: {
  defaultCategory?: string;
  lockCategory?: boolean;
  prefillSubject?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  prefillPayload?: Record<string, string>;
  consentText?: string;
  submitLabel?: string;
  compact?: boolean;
}) {
  const [category, setCategory] = useState(defaultCategory);
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [subject, setSubject] = useState(prefillSubject);
  const [message, setMessage] = useState("");
  const [payload, setPayload] = useState<Record<string, string>>(prefillPayload);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ referenceCode: string; message: string } | null>(null);

  const activeCategoryDef =
    ENQUIRY_CATEGORIES.find((c) => c.value === category) ?? ENQUIRY_CATEGORIES[ENQUIRY_CATEGORIES.length - 1]!;

  const showCompanyField = [
    "workforce_employer",
    "pharma_consultancy",
    "pharma_supply",
    "ayurvedic",
    "veterinary",
    "partnership",
  ].includes(category);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!privacyConsent) {
      setError("Please confirm the privacy consent checkbox before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          fullName,
          companyName: companyName || undefined,
          email,
          phone: phone || undefined,
          country: country || undefined,
          subject: subject || undefined,
          message: message || undefined,
          payload,
          sourcePath: typeof window !== "undefined" ? window.location.pathname : undefined,
          relatedEntityType,
          relatedEntityId,
          privacyConsent,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit your enquiry. Please review your details.");
        return;
      }
      setReceipt({
        referenceCode: data.referenceCode,
        message: data.message || "Thank you. Your enquiry has been received.",
      });
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="mt-4 text-xl font-bold text-slate-900">Enquiry Submitted Successfully</h3>
        <p className="mt-2 text-sm text-slate-600">{receipt.message}</p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900">
          Reference Code: <span className="font-mono text-emerald-700">{receipt.referenceCode}</span>
        </div>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              setFullName("");
              setCompanyName("");
              setEmail("");
              setPhone("");
              setMessage("");
              setPayload({});
              setPrivacyConsent(false);
            }}
            className="text-sm font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
          >
            Submit another enquiry
          </button>
        </div>
      </div>
    );
  }

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-200";
  const labelClass = "block text-sm font-medium text-slate-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Honeypot anti-spam trap */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="hp-website">Website</label>
        <input
          id="hp-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {!lockCategory && (
        <div>
          <label htmlFor="enq-category" className={labelClass}>
            Which business or service are you contacting? <span className="text-red-600">*</span>
          </label>
          <select
            id="enq-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass}
          >
            {ENQUIRY_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-slate-500">{activeCategoryDef.description}</p>
        </div>
      )}

      <div className={`grid grid-cols-1 gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div>
          <label htmlFor="enq-name" className={labelClass}>
            {showCompanyField ? "Contact Person Name" : "Full Name"} <span className="text-red-600">*</span>
          </label>
          <input
            id="enq-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className={inputClass}
          />
        </div>

        {showCompanyField && (
          <div>
            <label htmlFor="enq-company" className={labelClass}>
              Company / Organisation Name
            </label>
            <input
              id="enq-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Organisation name"
              className={inputClass}
            />
          </div>
        )}

        <div>
          <label htmlFor="enq-email" className={labelClass}>
            Email Address <span className="text-red-600">*</span>
          </label>
          <input
            id="enq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="enq-phone" className={labelClass}>
            Phone / WhatsApp Number
          </label>
          <input
            id="enq-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 / +7 ..."
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="enq-country" className={labelClass}>
            Country
          </label>
          <input
            id="enq-country"
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g., India, Russia"
            className={inputClass}
          />
        </div>

        {!compact && (
          <div>
            <label htmlFor="enq-subject" className={labelClass}>
              Subject (Optional)
            </label>
            <input
              id="enq-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief subject"
              className={inputClass}
            />
          </div>
        )}
      </div>

      {/* Dynamic business-specific fields */}
      {activeCategoryDef.extraFields.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {activeCategoryDef.label} — Specific Details
          </p>
          <div className={`grid grid-cols-1 gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
            {activeCategoryDef.extraFields.map((field) => (
              <div key={field.name}>
                <label htmlFor={`enq-extra-${field.name}`} className={labelClass}>
                  {field.label}
                </label>
                {field.type === "select" ? (
                  <select
                    id={`enq-extra-${field.name}`}
                    value={payload[field.name] ?? ""}
                    onChange={(e) => setPayload((p) => ({ ...p, [field.name]: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">Select an option</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`enq-extra-${field.name}`}
                    type={field.type === "number" ? "number" : "text"}
                    value={payload[field.name] ?? ""}
                    onChange={(e) => setPayload((p) => ({ ...p, [field.name]: e.target.value }))}
                    placeholder={field.placeholder}
                    className={inputClass}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="enq-message" className={labelClass}>
          Additional Details / Requirements
        </label>
        <textarea
          id="enq-message"
          rows={compact ? 3 : 4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Please describe your requirement clearly. Do not include passport scans or sensitive medical documents."
          className={inputClass}
        />
      </div>

      <div className="flex items-start gap-3">
        <input
          id="enq-consent"
          type="checkbox"
          required
          checked={privacyConsent}
          onChange={(e) => setPrivacyConsent(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
        />
        <label htmlFor="enq-consent" className="text-xs leading-relaxed text-slate-600">
          {consentText} Do not submit sensitive identity numbers, passport copies, or personal medical records via this form.
        </label>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="brand-bg inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        <span>{submitting ? "Submitting..." : submitLabel}</span>
      </button>
    </form>
  );
}
