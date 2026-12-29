import { notFound } from "next/navigation";
import { GraduationCap, MapPin } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EnquiryForm } from "@/components/EnquiryForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function UniversityDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const university = await prisma.university.findUnique({
    where: { slug },
    include: {
      courses: { where: { status: "published" }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
    },
  });
  if (!university || university.status !== "published") notFound();

  const guides = [
    { label: "Admission Requirements", text: university.admissionRequirements },
    { label: "Application Process", text: university.applicationProcess },
    { label: "Eligibility Guidance", text: university.eligibility },
    { label: "Documentation Checklist", text: university.documentationGuide },
    { label: "Visa Guidance", text: university.visaGuide },
    { label: "Accommodation Assistance", text: university.accommodationGuide },
    { label: "Pre-Departure Guidance", text: university.preDepartureGuide },
    { label: "Student Support Services", text: university.supportServices },
  ].filter((g) => g.text && g.text.trim().length > 0);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Study in Russia", href: "/study-in-russia" },
              { label: "Universities", href: "/study-in-russia/universities" },
              { label: university.name },
            ]}
            light
          />
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {university.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={university.logoUrl} alt={`${university.name} logo`} className="h-16 w-16 rounded-xl bg-white p-1.5 object-contain" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/15">
                <GraduationCap className="h-8 w-8" />
              </div>
            )}
            <div>
              <p className="inline-flex items-center gap-1 text-xs text-slate-200">
                <MapPin className="h-3.5 w-3.5" /> {university.city}, {university.country}
              </p>
              <h1 className="mt-1 text-3xl font-bold">{university.name}</h1>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            {university.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={university.coverImageUrl} alt={university.name} className="w-full max-h-[380px] rounded-2xl border border-slate-200 object-cover" />
            )}
            <div>
              <h2 className="text-xl font-bold text-slate-900">Overview</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {university.description || university.shortDescription}
              </p>
            </div>

            {university.courses.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-4">Listed Courses & Degree Programmes</h2>
                <div className="space-y-4">
                  {university.courses.map((c) => (
                    <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">{c.degreeLevel}</span>
                        {c.fieldOfStudy && <span className="text-slate-500">{c.fieldOfStudy}</span>}
                        {c.duration && <span className="text-slate-500">· {c.duration}</span>}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">{c.name}</h3>
                      <p className="mt-1.5 text-sm text-slate-600">{c.description}</p>
                      {(c.languageOfInstruction || c.intakeInfo) && (
                        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                          {c.languageOfInstruction && <span><strong>Language:</strong> {c.languageOfInstruction}</span>}
                          {c.intakeInfo && <span><strong>Intake:</strong> {c.intakeInfo}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {guides.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {guides.map((g) => (
                  <div key={g.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                    <h3 className="text-sm font-bold text-slate-900">{g.label}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 whitespace-pre-line">{g.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <h2 className="text-lg font-bold text-slate-900">Enquire About This University</h2>
              <p className="mt-1 text-xs text-slate-600 mb-5">
                Request admission guidance regarding <strong>{university.name}</strong>.
              </p>
              <EnquiryForm
                defaultCategory="education"
                lockCategory
                compact
                prefillSubject={`University Enquiry: ${university.name}`}
                prefillPayload={{ preferredUniversity: university.name }}
                relatedEntityType="university"
                relatedEntityId={university.id}
                submitLabel="Request Admission Guidance"
              />
            </div>
          </aside>
        </div>
      </section>
    </PublicShell>
  );
}
