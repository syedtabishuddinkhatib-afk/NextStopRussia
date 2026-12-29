import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { sanitizeHtml } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body?.sectionType) {
    return NextResponse.json({ error: "Section layout type is required." }, { status: 400 });
  }

  const maxSort = await prisma.pageSection.aggregate({
    where: { pageId: id },
    _max: { sortOrder: true },
  });

  const section = await prisma.pageSection.create({
    data: {
      pageId: id,
      sectionType: String(body.sectionType),
      title: body.title ? String(body.title).trim() : null,
      subtitle: body.subtitle ? String(body.subtitle).trim() : null,
      bodyHtml: body.bodyHtml ? sanitizeHtml(String(body.bodyHtml)) : null,
      imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
      imageAlt: body.imageAlt ? String(body.imageAlt).trim() : null,
      ctaLabel: body.ctaLabel ? String(body.ctaLabel).trim() : null,
      ctaUrl: body.ctaUrl ? String(body.ctaUrl).trim() : null,
      secondaryCtaLabel: body.secondaryCtaLabel ? String(body.secondaryCtaLabel).trim() : null,
      secondaryCtaUrl: body.secondaryCtaUrl ? String(body.secondaryCtaUrl).trim() : null,
      contentJson: typeof body.contentJson === "string" ? body.contentJson : JSON.stringify(body.contentJson ?? {}),
      settingsJson: typeof body.settingsJson === "string" ? body.settingsJson : JSON.stringify(body.settingsJson ?? {}),
      translationsJson:
        typeof body.translationsJson === "string" ? body.translationsJson : JSON.stringify(body.translationsJson ?? {}),
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
      isVisible: body.isVisible !== false,
    },
  });

  await logActivity({
    userId: user.id,
    action: "section_created",
    entityType: "page_section",
    entityId: section.id,
    summary: `Added ${section.sectionType} section to page ${id}`,
  });
  revalidatePublicSite();
  return NextResponse.json({ item: section }, { status: 201 });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);

  // Batch reorder support: { reorder: [sectionId1, sectionId2, ...] }
  if (Array.isArray(body?.reorder)) {
    const ids = body.reorder.map((x: unknown) => String(x));
    await prisma.$transaction(
      ids.map((sectionId: string, idx: number) =>
        prisma.pageSection.updateMany({
          where: { id: sectionId, pageId: id },
          data: { sortOrder: idx + 1 },
        })
      )
    );
    await logActivity({
      userId: user.id,
      action: "sections_reordered",
      entityType: "page",
      entityId: id,
      summary: `Reordered ${ids.length} sections on page ${id}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true });
  }

  const sectionId = String(body?.sectionId || "");
  if (!sectionId) return NextResponse.json({ error: "sectionId is required." }, { status: 400 });

  const existing = await prisma.pageSection.findFirst({ where: { id: sectionId, pageId: id } });
  if (!existing) return NextResponse.json({ error: "Section not found." }, { status: 404 });

  const updated = await prisma.pageSection.update({
    where: { id: sectionId },
    data: {
      sectionType: body.sectionType !== undefined ? String(body.sectionType) : existing.sectionType,
      title: body.title !== undefined ? (body.title ? String(body.title).trim() : null) : existing.title,
      subtitle: body.subtitle !== undefined ? (body.subtitle ? String(body.subtitle).trim() : null) : existing.subtitle,
      bodyHtml: body.bodyHtml !== undefined ? sanitizeHtml(String(body.bodyHtml || "")) : existing.bodyHtml,
      imageUrl: body.imageUrl !== undefined ? (body.imageUrl ? String(body.imageUrl).trim() : null) : existing.imageUrl,
      imageAlt: body.imageAlt !== undefined ? (body.imageAlt ? String(body.imageAlt).trim() : null) : existing.imageAlt,
      ctaLabel: body.ctaLabel !== undefined ? (body.ctaLabel ? String(body.ctaLabel).trim() : null) : existing.ctaLabel,
      ctaUrl: body.ctaUrl !== undefined ? (body.ctaUrl ? String(body.ctaUrl).trim() : null) : existing.ctaUrl,
      secondaryCtaLabel:
        body.secondaryCtaLabel !== undefined
          ? body.secondaryCtaLabel
            ? String(body.secondaryCtaLabel).trim()
            : null
          : existing.secondaryCtaLabel,
      secondaryCtaUrl:
        body.secondaryCtaUrl !== undefined
          ? body.secondaryCtaUrl
            ? String(body.secondaryCtaUrl).trim()
            : null
          : existing.secondaryCtaUrl,
      contentJson:
        body.contentJson !== undefined
          ? typeof body.contentJson === "string"
            ? body.contentJson
            : JSON.stringify(body.contentJson)
          : existing.contentJson,
      settingsJson:
        body.settingsJson !== undefined
          ? typeof body.settingsJson === "string"
            ? body.settingsJson
            : JSON.stringify(body.settingsJson)
          : existing.settingsJson,
      translationsJson:
        body.translationsJson !== undefined
          ? typeof body.translationsJson === "string"
            ? body.translationsJson
            : JSON.stringify(body.translationsJson)
          : existing.translationsJson,
      isVisible: body.isVisible !== undefined ? Boolean(body.isVisible) : existing.isVisible,
      sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : existing.sortOrder,
    },
  });

  await logActivity({
    userId: user.id,
    action: "section_updated",
    entityType: "page_section",
    entityId: sectionId,
    summary: `Updated ${updated.sectionType} section`,
  });
  revalidatePublicSite();
  return NextResponse.json({ item: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_PAGES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const sectionId = searchParams.get("sectionId");
  if (!sectionId) return NextResponse.json({ error: "sectionId query param required." }, { status: 400 });

  await prisma.pageSection.deleteMany({ where: { id: sectionId, pageId: id } });
  await logActivity({
    userId: user.id,
    action: "section_deleted",
    entityType: "page_section",
    entityId: sectionId,
    summary: `Removed section ${sectionId} from page ${id}`,
  });
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
