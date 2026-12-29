import Link from "next/link";
import { GraduationCap, MapPin, Search } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function UniversitiesDirectoryPage(context: {
  searchParams: Promise<{ q?: string; city?: string }>;
}) {
  const { q = "", city = "" } = await context.searchParams;
  const search = q.trim();

  const [allCities, universities] = await Promise.all([
    prisma.university.findMany({ where: { status: "published" }, select: { city: true }, distinct: ["city"] }),
    prisma.university.findMany({
      where: {
        status: "published",
        ...(city ? { city } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { city: { contains: search } },
                { shortDescription: { contains: search } },
              ],
            }
          : {}),
      },
      include: {
        courses: { where: { status: "published" }, select: { id: true, name: true, degreeLevel: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Study in Russia", href: "/study-in-russia" }, { label: "University Directory" }]} light />
          <h1 className="text-3xl font-bold sm:text-4xl">University Directory</h1>
          <p className="mt-2 text-sm text-slate-200 max-w-2xl">
            Browse listed Russian universities and attached degree programmes. All entries are managed dynamically from the Admin Panel.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <form method="GET" action="/study-in-russia/universities" className="flex flex-1 max-w-lg gap-2">
            {city && <input type="hidden" name="city" value={city} />}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                name="q"
                defaultValue={search}
                placeholder="Search universities or cities..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="brand-bg rounded-lg px-4 py-2 text-sm font-semibold text-white">Search</button>
          </form>

          <div className="flex flex-wrap gap-2">
            <Link href="/study-in-russia/universities" className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${!city ? "brand-bg border-transparent text-white" : "border-slate-300 text-slate-700"}`}>
              All Cities
            </Link>
            {allCities.map((c) => (
              <Link
                key={c.city}
                href={`/study-in-russia/universities?city=${encodeURIComponent(c.city)}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${city === c.city ? "brand-bg border-transparent text-white" : "border-slate-300 text-slate-700"}`}
              >
                {c.city}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {universities.map((u) => (
            <Link
              key={u.id}
              href={`/study-in-russia/universities/${u.slug}`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md transition-all"
            >
              {u.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.coverImageUrl} alt={u.name} loading="lazy" className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-32 items-center justify-center bg-slate-100 text-slate-400">
                  <GraduationCap className="h-10 w-10" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {u.city}</span>
                  {u.isFeatured && <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Featured</span>}
                </div>
                <h2 className="mt-2 text-lg font-bold text-slate-900 group-hover:underline">{u.name}</h2>
                <p className="mt-2 flex-1 text-sm text-slate-600 line-clamp-3">{u.shortDescription}</p>
                {u.courses.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {u.courses.slice(0, 3).map((c) => (
                      <span key={c.id} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                        {c.degreeLevel}: {c.name.slice(0, 22)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
