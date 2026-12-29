import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { slugify } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const item = await prisma.product.update({
    where: { id },
    data: {
      categoryId: body?.categoryId !== undefined ? (body.categoryId || null) : existing.categoryId,
      slug: body?.slug ? slugify(String(body.slug)) : existing.slug,
      name: body?.name !== undefined ? String(body.name).trim() : existing.name,
      brandName: body?.brandName !== undefined ? (body.brandName || null) : existing.brandName,
      genericName: body?.genericName !== undefined ? (body.genericName || null) : existing.genericName,
      shortDescription: body?.shortDescription !== undefined ? String(body.shortDescription).trim() : existing.shortDescription,
      description: body?.description !== undefined ? String(body.description).trim() : existing.description,
      composition: body?.composition !== undefined ? (body.composition || null) : existing.composition,
      dosageForm: body?.dosageForm !== undefined ? (body.dosageForm || null) : existing.dosageForm,
      strength: body?.strength !== undefined ? (body.strength || null) : existing.strength,
      packagingInfo: body?.packagingInfo !== undefined ? (body.packagingInfo || null) : existing.packagingInfo,
      manufacturer: body?.manufacturer !== undefined ? (body.manufacturer || null) : existing.manufacturer,
      sourcingInfo: body?.sourcingInfo !== undefined ? (body.sourcingInfo || null) : existing.sourcingInfo,
      regulatoryInfo: body?.regulatoryInfo !== undefined ? (body.regulatoryInfo || null) : existing.regulatoryInfo,
      marketsServed: body?.marketsServed !== undefined ? (body.marketsServed || null) : existing.marketsServed,
      specificationsJson:
        body?.specificationsJson !== undefined
          ? typeof body.specificationsJson === "string"
            ? body.specificationsJson
            : JSON.stringify(body.specificationsJson)
          : existing.specificationsJson,
      coverImageUrl: body?.coverImageUrl !== undefined ? (body.coverImageUrl || null) : existing.coverImageUrl,
      galleryJson:
        body?.galleryJson !== undefined
          ? typeof body.galleryJson === "string"
            ? body.galleryJson
            : JSON.stringify(body.galleryJson)
          : existing.galleryJson,
      documentsJson:
        body?.documentsJson !== undefined
          ? typeof body.documentsJson === "string"
            ? body.documentsJson
            : JSON.stringify(body.documentsJson)
          : existing.documentsJson,
      status: ["published", "draft", "archived"].includes(body?.status) ? body.status : existing.status,
      isFeatured: body?.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
      sortOrder: body?.sortOrder !== undefined ? Number(body.sortOrder) : existing.sortOrder,
      seoTitle: body?.seoTitle !== undefined ? (body.seoTitle || null) : existing.seoTitle,
      seoDescription: body?.seoDescription !== undefined ? (body.seoDescription || null) : existing.seoDescription,
    },
    include: { category: true },
  });

  await logActivity({
    userId: user.id,
    action: "product_updated",
    entityType: `product_${item.domain}`,
    entityId: id,
    summary: `Updated ${item.domain} product "${item.name}" (${item.status})`,
  });
  revalidatePublicSite();
  return NextResponse.json({ item });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

  await prisma.product.delete({ where: { id } });
  await logActivity({
    userId: user.id,
    action: "product_deleted",
    entityType: `product_${existing.domain}`,
    entityId: id,
    summary: `Deleted ${existing.domain} product "${existing.name}"`,
  });
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
