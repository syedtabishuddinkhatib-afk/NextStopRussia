import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EnquiryForm } from "@/components/EnquiryForm";
import { prisma } from "@/lib/prisma";
import { safeJsonParse } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function WorkerCategoryDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const cat = await prisma.workerCategory.findUnique({ where: { slug } });
  if (!cat || cat.status !== "published") notFound();

  const skills = safeJsonParse<string[]>(cat.skillsJson, []);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Workforce Solutions", href: "/workforce-solutions" },
              { label: cat.title },
            ]}
            light
          />
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">{cat.sector}</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{cat.title}</h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            {cat.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cat.coverImageUrl} alt={cat.title} className="w-full max-h-[360px] rounded-2xl object-cover border border-slate-200" />
            )}
            <div>
              <h2 className="text-xl font-bold text-slate-900">Category Overview</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">{cat.description}</p>
            </div>
            {skills.length > 0 && (
              <div>
                <h2 className="text-lg font-bold text-slate-900 mb-3">Core Skills Scope</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {skills.map((s, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {cat.experienceRequirements && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <strong className="block text-slate-900 mb-1">Experience Requirements</strong>
                  <span className="text-slate-600 text-xs">{cat.experienceRequirements}</span>
                </div>
              )}
              {cat.availabilityNote && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <strong className="block text-slate-900 mb-1">Availability</strong>
                  <span className="text-slate-600 text-xs">{cat.availabilityNote}</span>
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <h2 className="text-lg font-bold text-slate-900">Request {cat.title}</h2>
              <p className="mt-1 text-xs text-slate-600 mb-5">Employer manpower requirement enquiry for this category.</p>
              <EnquiryForm
                defaultCategory="workforce_employer"
                lockCategory
                compact
                prefillSubject={`Workforce Request: ${cat.title}`}
                prefillPayload={{ workerCategory: cat.title }}
                submitLabel="Submit Requirement"
              />
            </div>
          </aside>
        </div>
      </section>
    </PublicShell>
  );
}
