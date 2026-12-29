"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Briefcase,
  MapPin,
  Calendar,
  Paperclip,
  X,
} from "lucide-react";

export type GuideBookingMode = "existing_package" | "already_in_russia" | "planning_trip";

export function GuideBookingForm({
  brandName,
  cities,
  services,
  languages,
  durations,
  consentText,
  initialMode = "already_in_russia",
  initialPackageName = "",
  initialCity = "",
}: {
  brandName: string;
  cities: string[];
  services: Array<{ id: string; title: string; isPrivateAvailable: boolean; isGroupAvailable: boolean }>;
  languages: Array<{ id: string; name: string; nativeName: string | null }>;
  durations: Array<{
    id: string;
    label: string;
    price: number | null;
    currency: string;
    showPricePublicly: boolean;
  }>;
  consentText: string;
  initialMode?: GuideBookingMode;
  initialPackageName?: string;
  initialCity?: string;
}) {
  const [mode, setMode] = useState<GuideBookingMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [contactMethod, setContactMethod] = useState("Email");

  const [city, setCity] = useState(initialCity || cities[0] || "Moscow");
  const [preferredDate, setPreferredDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState(durations[0]?.label || "");
  const [travellers, setTravellers] = useState("2");
  const [selectedLangs, setSelectedLangs] = useState<string[]>(languages[0] ? [languages[0].name] : []);
  const [otherLanguage, setOtherLanguage] = useState("");
  const [serviceType, setServiceType] = useState(services[0]?.title || "");
  const [arrangement, setArrangement] = useState<"Private" | "Group">("Private");

  // Existing package fields
  const [packageRef, setPackageRef] = useState("");
  const [packageName, setPackageName] = useState(initialPackageName);
  const [packageTravelDates, setPackageTravelDates] = useState("");
  const [preferredGuideDates, setPreferredGuideDates] = useState("");

  // Already in Russia fields
  const [currentCity, setCurrentCity] = useState(initialCity || "");
  const [accommodation, setAccommodation] = useState("");
  const [meetingPoint, setMeetingPoint] = useState("");
  const [locationsToVisit, setLocationsToVisit] = useState("");
  const [urgency, setUrgency] = useState("Upcoming date");

  const [message, setMessage] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot

  // Optional non-sensitive itinerary attachment
  const [attachment, setAttachment] = useState<{ path: string; name: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ referenceCode: string; message: string } | null>(null);

  function toggleLang(name: string) {
    setSelectedLangs((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/enquiries/attachment", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not attach file.");
        return;
      }
      setAttachment({ path: data.attachmentPath, name: data.attachmentName });
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!privacyConsent) {
      setError("Please confirm the privacy consent checkbox before submitting.");
      return;
    }

    const combinedLangs = [...selectedLangs, ...(otherLanguage.trim() ? [`Other: ${otherLanguage.trim()}`] : [])];
    const modeLabel =
      mode === "existing_package"
        ? `Already booked a ${brandName} travel package`
        : mode === "already_in_russia"
        ? "Already in Russia and need a local guide"
        : "Planning a Russia trip in advance";

    const payload: Record<string, string> = {
      bookingType: modeLabel,
      preferredContactMethod: contactMethod,
      city,
      preferredDate,
      startTime,
      preferredDuration: duration,
      travellers,
      preferredLanguages: combinedLangs.join(", "),
      serviceType,
      arrangement,
    };

    if (mode === "existing_package") {
      if (packageRef) payload.packageBookingReference = packageRef;
      if (packageName) payload.packageName = packageName;
      if (packageTravelDates) payload.packageTravelDates = packageTravelDates;
      if (preferredGuideDates) payload.preferredGuideDates = preferredGuideDates;
    } else if (mode === "already_in_russia") {
      if (currentCity) payload.currentCity = currentCity;
      if (accommodation) payload.hotelOrAccommodation = accommodation;
      if (meetingPoint) payload.preferredMeetingPoint = meetingPoint;
      if (locationsToVisit) payload.locationsToVisit = locationsToVisit;
      payload.urgency = urgency;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "guide_assistance",
          fullName,
          email,
          phone,
          country,
          subject: `Local Guide Request (${city}${preferredDate ? `, ${preferredDate}` : ""})`,
          message,
          payload,
          attachmentPath: attachment?.path ?? undefined,
          attachmentName: attachment?.name ?? undefined,
          sourcePath: typeof window !== "undefined" ? window.location.pathname : undefined,
          privacyConsent,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check all required fields and try again.");
        return;
      }
      setReceipt({
        referenceCode: data.referenceCode,
        message: "Your local guide enquiry has been received. Our team will confirm availability, supported language, and quotation using your preferred contact method.",
      });
    } catch {
      setError("Network error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="mt-4 text-xl font-bold text-slate-900">Guide Request Received</h3>
        <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">{receipt.message}</p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900">
          Reference Number: <span className="font-mono text-emerald-700">{receipt.referenceCode}</span>
        </div>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              setMessage("");
              setAttachment(null);
              setPrivacyConsent(false);
            }}
            className="text-sm font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
          >
            Submit another guide request
          </button>
        </div>
      </div>
    );
  }

  const inputCls =
    "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-200";
  const labelCls = "block text-xs font-semibold text-slate-700";

  const modes: Array<{ id: GuideBookingMode; title: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "existing_package", title: `I have already booked a ${brandName} travel package`, icon: Briefcase },
    { id: "already_in_russia", title: "I am already in Russia and need a local guide", icon: MapPin },
    { id: "planning_trip", title: "I am planning a Russia trip and want to arrange a guide in advance", icon: Calendar },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="guide-hp">Website</label>
        <input id="guide-hp" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {/* Step 1: Booking Context */}
      <div>
        <p className="text-sm font-bold text-slate-900 mb-3">
          How would you like to use our guide service? <span className="text-red-600">*</span>
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {modes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-400"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "text-amber-300" : "text-slate-500"}`} />
                <span className="text-xs font-semibold leading-snug">{m.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conditional Context Fields */}
      {mode === "existing_package" && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-900">Existing Package Details (Optional)</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Package Booking Reference</label>
              <input className={inputCls} value={packageRef} onChange={(e) => setPackageRef(e.target.value)} placeholder="e.g., ENQ-..." />
            </div>
            <div>
              <label className={labelCls}>Package Name</label>
              <input className={inputCls} value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="e.g., Combined Moscow & St. Petersburg" />
            </div>
            <div>
              <label className={labelCls}>Travel Dates</label>
              <input className={inputCls} value={packageTravelDates} onChange={(e) => setPackageTravelDates(e.target.value)} placeholder="e.g., 10–17 July 2027" />
            </div>
            <div>
              <label className={labelCls}>Preferred Guide Dates</label>
              <input className={inputCls} value={preferredGuideDates} onChange={(e) => setPreferredGuideDates(e.target.value)} placeholder="e.g., 11 & 12 July" />
            </div>
          </div>
        </div>
      )}

      {mode === "already_in_russia" && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-900">Already in Russia — Current Details</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Current City</label>
              <input className={inputCls} value={currentCity} onChange={(e) => setCurrentCity(e.target.value)} placeholder="e.g., Moscow" />
            </div>
            <div>
              <label className={labelCls}>When do you need the guide?</label>
              <select className={inputCls} value={urgency} onChange={(e) => setUrgency(e.target.value)}>
                <option value="Immediately / Next 24 hours">Immediately / Next 24 hours</option>
                <option value="Tomorrow">Tomorrow</option>
                <option value="Upcoming date">On a specific upcoming date</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Hotel / Accommodation (Optional)</label>
              <input className={inputCls} value={accommodation} onChange={(e) => setAccommodation(e.target.value)} placeholder="Hotel name or district" />
            </div>
            <div>
              <label className={labelCls}>Preferred Meeting Point</label>
              <input className={inputCls} value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} placeholder="e.g., Hotel lobby or metro station" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Locations You Want to Visit</label>
              <input className={inputCls} value={locationsToVisit} onChange={(e) => setLocationsToVisit(e.target.value)} placeholder="e.g., Museums, shopping district, city landmarks" />
            </div>
          </div>
        </div>
      )}

      {/* Customer Information */}
      <div className="space-y-4 border-t border-slate-200 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Customer Information</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Full Name <span className="text-red-600">*</span></label>
            <input required className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" />
          </div>
          <div>
            <label className={labelCls}>Email Address <span className="text-red-600">*</span></label>
            <input required type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className={labelCls}>WhatsApp or Phone Number</label>
            <input type="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 / +7 ..." />
          </div>
          <div>
            <label className={labelCls}>Country of Residence</label>
            <input className={inputCls} value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g., India" />
          </div>
          <div>
            <label className={labelCls}>Preferred Contact Method</label>
            <select className={inputCls} value={contactMethod} onChange={(e) => setContactMethod(e.target.value)}>
              <option value="Email">Email</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Phone Call">Phone Call</option>
            </select>
          </div>
        </div>
      </div>

      {/* Guide Service Requirements */}
      <div className="space-y-4 border-t border-slate-200 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Guide &amp; Travel Information</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelCls}>City Where Guide Is Required</label>
            <select className={inputCls} value={city} onChange={(e) => setCity(e.target.value)}>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value="Other Russian City">Other Russian City</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Preferred Date</label>
            <input type="date" className={inputCls} value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Preferred Start Time</label>
            <input type="time" className={inputCls} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Required Duration</label>
            <select className={inputCls} value={duration} onChange={(e) => setDuration(e.target.value)}>
              {durations.map((d) => (
                <option key={d.id} value={d.label}>
                  {d.label}{d.showPricePublicly && d.price != null ? ` (${d.currency} ${d.price})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Number of Travellers</label>
            <input type="number" min={1} className={inputCls} value={travellers} onChange={(e) => setTravellers(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Arrangement</label>
            <select className={inputCls} value={arrangement} onChange={(e) => setArrangement(e.target.value as "Private" | "Group")}>
              <option value="Private">Private Guide</option>
              <option value="Group">Group Guide</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className={labelCls}>Type of Guide Service</label>
            <select className={inputCls} value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
              {services.map((s) => <option key={s.id} value={s.title}>{s.title}</option>)}
            </select>
          </div>
        </div>

        {/* Multi-language selection */}
        <div>
          <label className={labelCls}>Preferred Guide Language(s) — select one or more</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {languages.map((l) => {
              const checked = selectedLangs.includes(l.name);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggleLang(l.name)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    checked
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {l.name}{l.nativeName && l.nativeName !== l.name ? ` (${l.nativeName})` : ""}
                </button>
              );
            })}
          </div>
          <input
            className="mt-2.5 w-full sm:w-80 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            value={otherLanguage}
            onChange={(e) => setOtherLanguage(e.target.value)}
            placeholder="Need another language? Request here (subject to availability)"
          />
        </div>
      </div>

      {/* Custom requirements & Optional Itinerary Upload */}
      <div className="space-y-4 border-t border-slate-200 pt-5">
        <div>
          <label className={labelCls}>Custom Requirements / Additional Notes</label>
          <textarea
            rows={4}
            className={inputCls}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us about accessibility needs, children, preferred pace, or specific places you would like to visit."
          />
        </div>

        <div>
          <label className={labelCls}>Optional: Attach Travel Itinerary (PDF, JPG, PNG, WebP — max 5 MB)</label>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Do <strong>not</strong> upload passports, visas, or sensitive identity documents through this form.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
              <span>{uploading ? "Uploading..." : "Attach Itinerary File"}</span>
              <input type="file" className="hidden" accept=".pdf,image/png,image/jpeg,image/webp" onChange={handleFileChange} disabled={uploading} />
            </label>
            {attachment && (
              <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-800">
                {attachment.name}
                <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment">
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Consent */}
      <div className="flex items-start gap-3">
        <input
          id="guide-consent"
          type="checkbox"
          required
          checked={privacyConsent}
          onChange={(e) => setPrivacyConsent(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300"
        />
        <label htmlFor="guide-consent" className="text-xs leading-relaxed text-slate-600">
          {consentText}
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
        disabled={submitting || uploading}
        className="brand-bg inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        <span>{submitting ? "Submitting Request..." : "Submit Local Guide Enquiry"}</span>
      </button>
    </form>
  );
}
