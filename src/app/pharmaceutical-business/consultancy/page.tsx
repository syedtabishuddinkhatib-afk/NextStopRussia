import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EnquiryForm } from "@/components/EnquiryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pharmaceutical Market Entry Consultancy — Russia",
  description: "Market entry research, regulatory coordination, product launch assistance, and commercial development for Indian pharmaceutical companies in Russia.",
};

export default function PharmaConsultancyPage() {
  const services = [
    { title: "Russian Market Entry Consultancy", desc: "Structured opportunity assessment, channel evaluation, and phased entry planning tailored to your portfolio." },
    { title: "Pharmaceutical Market Research", desc: "Competitive landscape scoping, category reviews, and commercial positioning insights." },
    { title: "Product Launch Assistance", desc: "Operational coordination supporting partner readiness and launch milestones." },
    { title: "Regulatory & Documentation Coordination", desc: "Structured coordination with qualified local specialists and dossier preparation workflows." },
    { title: "Market Access Support", desc: "Commercial introductions and alignment with relevant market access stakeholders." },
    { title: "Distribution & Commercial Coordination", desc: "Distributor identification, communication support, and ongoing commercial coordination." },
    { title: "Business Development", desc: "Cross-border partnership facilitation between Indian manufacturers and Russian healthcare businesses." },
    { title: "Portfolio Representation", desc: "Dedicated representation for approved pharmaceutical product lines seeking Russia presence." },
  ];

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Pharmaceutical Business", href: "/pharmaceutical-business" },
              { label: "Consultancy & Market Entry" },
            ]}
            light
          />
          <h1 className="text-3xl font-bold sm:text-4xl">Pharmaceutical Consultancy &amp; Market Entry</h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-slate-200">
            Supporting Indian pharmaceutical companies aiming to introduce, register, launch, and expand approved products in the Russian market.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Consultancy Scope</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {services.map((s) => (
                <div key={s.title} className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0 brand-accent-text" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">Consultancy Enquiry</h2>
              <p className="mt-1 text-xs text-slate-600 mb-5">
                Share your company profile and Russia market-entry objective.
              </p>
              <EnquiryForm
                defaultCategory="pharma_consultancy"
                lockCategory
                compact
                submitLabel="Submit Consultancy Enquiry"
              />
            </div>
          </aside>
        </div>
      </section>
    </PublicShell>
  );
}
