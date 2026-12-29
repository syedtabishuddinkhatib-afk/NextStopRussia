import Link from "next/link";
import { Calendar, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function NewsPage(context: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await context.searchParams;
  const posts = await prisma.post.findMany({
    where: {
      status: "published",
      ...(category ? { category } : {}),
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });

  const categories = ["all", "education", "admissions", "travel", "workforce", "pharma", "business", "company-news"];

  return (
    <PublicShell>
      <section className="brand-bg text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "News & Announcements" }]} light />
          <h1 className="text-3xl font-bold sm:text-4xl">News, Updates & Announcements</h1>
          <p className="mt-2 text-sm text-slate-200">
            Admission notices, travel updates, industry news, and corporate announcements.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Link
              key={cat}
              href={cat === "all" ? "/news" : `/news?category=${cat}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize ${
                (category || "all") === cat
                  ? "brand-bg border-transparent text-white"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {cat.replace("-", " ")}
            </Link>
          ))}
        </div>

        {posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            No announcements published in this category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/news/${post.slug}`}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md transition-all"
              >
                {post.coverImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.coverImageUrl} alt={post.title} loading="lazy" className="h-44 w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="capitalize font-semibold brand-accent-text">{post.category.replace("-", " ")}</span>
                    {post.publishedAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(post.publishedAt).toLocaleDateString("en-GB")}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-bold text-slate-900 group-hover:underline">{post.title}</h2>
                  <p className="mt-2 flex-1 text-sm text-slate-600 line-clamp-3">{post.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold brand-text">
                    Read Article <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  );
}
