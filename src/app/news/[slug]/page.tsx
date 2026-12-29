import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { prisma } from "@/lib/prisma";
import { sanitizeHtml } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function NewsDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const post = await prisma.post.findUnique({ where: { slug } });
  if (!post || post.status !== "published") notFound();

  return (
    <PublicShell>
      <section className="brand-bg text-white py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "News", href: "/news" }, { label: post.title }]} light />
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-200 mb-3">
            <span className="rounded bg-white/15 px-2.5 py-0.5 capitalize">{post.category.replace("-", " ")}</span>
            {post.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(post.publishedAt).toLocaleDateString("en-GB")}
              </span>
            )}
            {post.authorName && <span>By {post.authorName}</span>}
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">{post.title}</h1>
        </div>
      </section>

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {post.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImageUrl} alt={post.title} className="mb-8 w-full rounded-2xl border border-slate-200 object-cover max-h-[460px]" />
        )}
        <div
          className="cms-prose text-base"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.contentHtml) }}
        />
        <div className="mt-10 pt-6 border-t border-slate-200">
          <Link href="/news" className="text-sm font-semibold brand-text hover:underline">
            ← Back to all news & announcements
          </Link>
        </div>
      </article>
    </PublicShell>
  );
}
