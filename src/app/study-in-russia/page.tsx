import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, FileCheck, GraduationCap, Home, MapPin, PlaneTakeoff, ShieldCheck, Users } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqAccordion } from "@/components/FaqAccordion";
import { EnquiryForm } from "@/components/EnquiryForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Study in Russia — International Education Consultancy",
  description: "Guidance for international and Indian students pursuing higher education at Russian universities, including documentation, visa, accommodation, and pre-departure support.",
};

export default async function StudyInRussiaPage() {
  const [universities, faqs, announcements] = await Promise.all([
    prisma.university.findMany({
      where: { status: "published" },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 6,
      include: { _count: { select: { courses: true } } },
    }),
    prisma.faq.findMany({ where: { category: "education", isVisible: true }, orderBy: { sortOrder: "asc" } }),
    prisma.post.findMany({
      where: { status: "published", category: { in: ["education", "admissions"] } },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
  ]);

  const supportPillars = [
    { icon: BookOpen, title: "Course & University Guidance", desc: "Structured help exploring programmes aligned with your academic background and goals." },
    { icon: FileCheck, title: "Application & Documentation", desc: "Step-by-step guidance on transcripts, translations, and institutional application forms." },
    { icon: ShieldCheck, title: "Admission Eligibility Review", desc: "Objective pre-screening against verified university-published entry criteria." },
    { icon: PlaneTakeoff, title: "Visa & Pre-Departure Guidance", desc: "Coordination of official invitation processes, consular checklist orientation, and travel prep." },
    { icon: Home, title: "Accommodation Assistance", desc: "Information on university dormitories and approved housing options where available." },
    { icon: Users, title: "Student Support Services", desc: "Ongoing orientation and communication support throughout the transition process." },
  ];

  return (
    <PublicShell>
      <section className="brand-bg text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Study in Russia" }]} light />
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              <GraduationCap className="h-3.5 w-3.5" /> International Education Consultancy
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Study in Russia With Clear, Documented Guidance
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-200">
              We assist students from India and across the world exploring higher education at Russian universities — from programme shortlisting and documentation through visa guidance, accommodation info, and pre-departure orientation.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/study-in-russia/universities" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100">
                Browse University Directory <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#student-enquiry" className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20">
                Student Enquiry Form
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Why Study & Support Services */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">End-to-End Student Support Pathways</h2>
          <p className="mt-2 text-sm text-slate-600">
            We publish only verified institutional information — admission, fee, scholarship, and visa decisions rest solely with universities and consular authorities.
          </p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {supportPillars.map((p) => (
            <div key={p.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <p.icon className="h-6 w-6 brand-text" />
              <h3 className="mt-3 text-base font-bold text-slate-900">{p.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* University Directory Preview */}
      <section className="border-y border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">University Profiles</h2>
              <p className="mt-1.5 text-sm text-slate-600">Dynamically populated from our database and updated via the Admin Panel.</p>
            </div>
            <Link href="/study-in-russia/universities" className="text-sm font-semibold brand-text hover:underline">
              View full directory →
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {universities.map((u) => (
              <Link
                key={u.id}
                href={`/study-in-russia/universities/${u.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md transition-all flex flex-col"
              >
                {u.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={u.coverImageUrl} alt={u.name} loading="lazy" className="h-40 w-full object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-slate-100 text-slate-400">
                    <GraduationCap className="h-9 w-9" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" /> {u.city}, {u.country}
                  </p>
                  <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{u.name}</h3>
                  <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-3">{u.shortDescription}</p>
                  <p className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-slate-500">
                    {u._count.courses} listed {u._count.courses === 1 ? "course" : "courses"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {announcements.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Admission Announcements</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {announcements.map((a) => (
              <Link key={a.id} href={`/news/${a.slug}`} className="rounded-xl border border-slate-200 p-5 hover:border-slate-300">
                <h3 className="font-semibold text-slate-900 text-sm">{a.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{a.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQs & Student Enquiry */}
      <section id="student-enquiry" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-5">Frequently Asked Questions</h2>
            <FaqAccordion items={faqs} />
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
              <h2 className="text-xl font-bold text-slate-900">Student Enquiry Form</h2>
              <p className="mt-1 text-xs text-slate-600 mb-5">
                Tell us your preferred programme and intended intake. Our education team will respond with documented guidance.
              </p>
              <EnquiryForm defaultCategory="education" lockCategory compact submitLabel="Submit Student Enquiry" />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
