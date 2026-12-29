import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { slugify } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const pages = await prisma.page.findMany({
    orderBy: [{ isHomepage: "desc" }, { isSystem: "desc" }, { updatedAt: "desc" }],
    include: { _count: { select: { sections: true } } },
  });
  return NextResponse.json({ items: pages });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => null);
  const title = String(body?.title || "").trim();
  if (!title) {
    return NextResponse.json({ error: "Page title is required." }, { status: 400 });
  }
  const slug = slugify(String(body?.slug || title));
  if (!slug) {
    return NextResponse.json({ error: "A valid URL slug is required." }, { status: 400 });
  }

  const existing = await prisma.page.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: `A page with slug "${slug}" already exists.` }, { status: 409 });
  }

  const status = body?.status === "published" ? "published" : "draft";
  const page = await prisma.page.create({
    data: {
      title,
      slug,
      subtitle: body?.subtitle ? String(body.subtitle).trim() : null,
      status,
      seoTitle: body?.seoTitle ? String(body.seoTitle).trim() : title,
      seoDescription: body?.seoDescription ? String(body.seoDescription).trim() : null,
      canonicalUrl: body?.canonicalUrl ? String(body.canonicalUrl).trim() : null,
      ogImageUrl: body?.ogImageUrl ? String(body.ogImageUrl).trim() : null,
      noIndex: Boolean(body?.noIndex),
      publishedAt: status === "published" ? new Date() : null,
    },
  });

  await logActivity({
    userId: user.id,
    action: "page_created",
    entityType: "page",
    entityId: page.id,
    summary: `Created page "${page.title}" (/${page.slug})`,
  });
  revalidatePublicSite([`/pages/${page.slug}`]);
  return NextResponse.json({ item: page }, { status: 201 });
}
