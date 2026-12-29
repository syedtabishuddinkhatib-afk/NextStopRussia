import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HardHat, ShieldAlert, Building2, UserCheck } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqAccordion } from "@/components/FaqAccordion";
import { EnquiryForm } from "@/components/EnquiryForm";
import { prisma } from "@/lib/prisma";
import { safeJsonParse } from "@/lib/security";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Workforce Solutions — Construction Manpower from India to Russia",
  description: "Contractual construction workforce sourcing and recruitment coordination from India for Russian employers.",
};

export default async function WorkforceSolutionsPage() {
  const [categories, faqs] = await Promise.all([
    prisma.workerCategory.findMany({ where: { status: "published" }, orderBy: { sortOrder: "asc" } }),
    prisma.faq.findMany({ where: { category: "workforce", isVisible: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const steps = [
    { step: "01", title: "Employer Requirement Brief", desc: "Companies submit trade categories, headcount, skills, location, and timeline." },
    { step: "02", title: "Sourcing & Trade Screening", desc: "Coordination of candidate profiles matching verified project specifications." },
    { step: "03", title: "Documentation & Compliance", desc: "Structured preparation of employment and mobilisation paperwork." },
    { step: "04", title: "Mobilisation Coordination", desc: "Planned onboarding schedules communicated transparently with both parties." },
  ];

  return (
    <PublicShell>
      <section className="brand-bg text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Workforce Solutions" }]} light />
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <HardHat className="h-3.5 w-3.5" /> India to Russia Manpower Coordination
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Contractual Workforce Solutions for Russian Businesses
            </h1>
            <p className="mt-4 text-base text-slate-200 leading-relaxed">
              Structured sourcing and recruitment coordination connecting Russian construction employers with skilled Indian finishing and trade workers through responsible, transparent processes.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#employer-enquiry" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-900">
                <Building2 className="h-4 w-4" /> Hire Workers (Employer)
              </a>
              <a href="#worker-enquiry" className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white">
                <UserCheck className="h-4 w-4" /> Register Interest (Worker)
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
          <span>
            Responsible recruitment notice: Submitting an enquiry does not guarantee employment, visa approval, salary levels, or placement timelines. All arrangements proceed only through verified, authorised documentation.
          </span>
        </div>

        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Available Worker Categories</h2>
        <p className="mt-2 text-sm text-slate-600">Initial focus on construction finishing and installation specialists — additional categories are added dynamically via the Admin Panel.</p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const skills = safeJsonParse<string[]>(cat.skillsJson, []);
            return (
              <Link
                key={cat.id}
                href={`/workforce-solutions/${cat.slug}`}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 hover:border-slate-300 hover:shadow-md transition-all"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider brand-accent-text">{cat.sector}</span>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900 group-hover:underline">{cat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 line-clamp-3 flex-1">{cat.shortDescription}</p>
                {skills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {skills.slice(0, 3).map((s, i) => (
                      <span key={i} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">{s}</span>
                    ))}
                  </div>
                )}
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold brand-text">
                  View Role Profile <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Process */}
      <section className="border-y border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">Recruitment & Mobilisation Process</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.step} className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-xs font-bold brand-accent-text">STEP {s.step}</span>
                <h3 className="mt-1 text-base font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Enquiry Pathways */}
      <section id="enquiries" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div id="employer-enquiry" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider brand-text">
              <Building2 className="h-4 w-4" /> For Russian Employers
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">Submit Workforce Requirement</h2>
            <p className="mt-1 text-xs text-slate-600 mb-5">Specify worker categories, headcount, location, and expected joining period.</p>
            <EnquiryForm defaultCategory="workforce_employer" lockCategory compact submitLabel="Submit Employer Requirement" />
          </div>

          <div id="worker-enquiry" className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider brand-accent-text">
              <UserCheck className="h-4 w-4" /> For Indian Workers
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">Register Interest in Opportunities</h2>
            <p className="mt-1 text-xs text-slate-600 mb-5">Share your trade, skills, experience, and availability. Do not upload passport documents here.</p>
            <EnquiryForm defaultCategory="workforce_worker" lockCategory compact submitLabel="Submit Worker Interest" />
          </div>
        </div>

        <div className="mt-14 max-w-4xl">
          <h2 className="text-2xl font-bold text-slate-900 mb-5">Workforce FAQs</h2>
          <FaqAccordion items={faqs} />
        </div>
      </section>
    </PublicShell>
  );
}
