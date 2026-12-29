import type { Metadata } from "next";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EnquiryForm } from "@/components/EnquiryForm";
import { getBranding, getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us & Enquiries",
  description: "Submit education, Russia travel, workforce, pharmaceutical, Herbals(Ayurvedic), veterinary, or corporate partnership enquiries.",
};

export default async function ContactPage(context: {
  searchParams: Promise<{ category?: string; subject?: string }>;
}) {
  const [params, settings, branding] = await Promise.all([
    context.searchParams,
    getSiteSettings(),
    getBranding(),
  ]);
  const c = settings.contact;

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Contact Us" }]} light />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Contact {branding.publicBrandName}</h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-200">
            Select the business vertical matching your requirement so the right specialist team receives your enquiry.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
              <h2 className="text-xl font-bold text-slate-900">Business & Service Enquiry Form</h2>
              <p className="mt-1.5 text-sm text-slate-600 mb-6">
                Fields adjust dynamically based on the service category you choose.
              </p>
              <EnquiryForm
                defaultCategory={params.category || "general"}
                prefillSubject={params.subject || ""}
                consentText={settings.privacy.consentText}
              />
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Office & Contact Details</h2>
              {c.email && (
                <div className="flex items-start gap-3 text-sm text-slate-700">
                  <Mail className="h-4 w-4 mt-1 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-semibold text-slate-900">Email</p>
                    <p className="break-all">{c.email}</p>
                    {c.secondaryEmail && <p className="break-all text-slate-500">{c.secondaryEmail}</p>}
                  </div>
                </div>
              )}
              {c.phone && (
                <div className="flex items-start gap-3 text-sm text-slate-700">
                  <Phone className="h-4 w-4 mt-1 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-semibold text-slate-900">Phone</p>
                    <p>{c.phone}</p>
                    {c.whatsapp && <p className="text-slate-500">WhatsApp: {c.whatsapp}</p>}
                  </div>
                </div>
              )}
              {c.indiaOffice && (
                <div className="flex items-start gap-3 text-sm text-slate-700">
                  <MapPin className="h-4 w-4 mt-1 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-semibold text-slate-900">India Office</p>
                    <p>{c.indiaOffice}</p>
                  </div>
                </div>
              )}
              {c.russiaOffice && (
                <div className="flex items-start gap-3 text-sm text-slate-700">
                  <MapPin className="h-4 w-4 mt-1 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-semibold text-slate-900">Russia Office</p>
                    <p>{c.russiaOffice}</p>
                  </div>
                </div>
              )}
              {c.businessHours && (
                <div className="flex items-start gap-3 text-sm text-slate-700">
                  <Clock className="h-4 w-4 mt-1 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-semibold text-slate-900">Business Hours</p>
                    <p>{c.businessHours}</p>
                  </div>
                </div>
              )}
              {c.mapUrl && (
                <a
                  href={c.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex text-xs font-semibold brand-text underline"
                >
                  Open Map Location →
                </a>
              )}
            </div>
          </aside>
        </div>
      </section>
    </PublicShell>
  );
}
