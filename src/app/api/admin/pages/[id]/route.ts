import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { slugify } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const page = await prisma.page.findUnique({
    where: { id },
    include: { sections: { orderBy: { sortOrder: "asc" } } },
  });
  if (!page) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  return NextResponse.json({ item: page });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.page.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Page not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const nextSlug = !existing.isSystem && body?.slug ? slugify(String(body.slug)) : existing.slug;
  const nextStatus =
    body?.status === "published" || body?.status === "draft" || body?.status === "archived"
      ? body.status
      : existing.status;

  const page = await prisma.page.update({
    where: { id },
    data: {
      title: body?.title !== undefined ? String(body.title).trim() : existing.title,
      subtitle: body?.subtitle !== undefined ? (body.subtitle ? String(body.subtitle).trim() : null) : existing.subtitle,
      slug: nextSlug,
      status: nextStatus,
      seoTitle: body?.seoTitle !== undefined ? (body.seoTitle ? String(body.seoTitle).trim() : null) : existing.seoTitle,
      seoDescription:
        body?.seoDescription !== undefined
          ? body.seoDescription
            ? String(body.seoDescription).trim()
            : null
          : existing.seoDescription,
      canonicalUrl:
        body?.canonicalUrl !== undefined ? (body.canonicalUrl ? String(body.canonicalUrl).trim() : null) : existing.canonicalUrl,
      ogImageUrl: body?.ogImageUrl !== undefined ? (body.ogImageUrl ? String(body.ogImageUrl).trim() : null) : existing.ogImageUrl,
      noIndex: body?.noIndex !== undefined ? Boolean(body.noIndex) : existing.noIndex,
      translationsJson: body?.translationsJson !== undefined ? String(body.translationsJson) : existing.translationsJson,
      publishedAt: nextStatus === "published" && !existing.publishedAt ? new Date() : existing.publishedAt,
    },
  });

  await logActivity({
    userId: user.id,
    action: "page_updated",
    entityType: "page",
    entityId: id,
    summary: `Updated page "${page.title}" (${page.status})`,
  });
  revalidatePublicSite([`/pages/${page.slug}`, `/${page.slug}`]);
  return NextResponse.json({ item: page });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.page.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  if (existing.isSystem || existing.isHomepage) {
    return NextResponse.json(
      { error: "System pages cannot be deleted. You may hide sections or edit their content instead." },
      { status: 400 }
    );
  }

  await prisma.page.delete({ where: { id } });
  await logActivity({
    userId: user.id,
    action: "page_deleted",
    entityType: "page",
    entityId: id,
    summary: `Deleted page "${existing.title}"`,
  });
  revalidatePublicSite([`/pages/${existing.slug}`]);
  return NextResponse.json({ ok: true });
}
