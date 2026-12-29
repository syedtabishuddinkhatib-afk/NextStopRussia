import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { slugify } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const domain = searchParams.get("domain");
  const q = searchParams.get("q")?.trim();

  const items = await prisma.product.findMany({
    where: {
      ...(domain ? { domain } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { brandName: { contains: q } },
              { genericName: { contains: q } },
            ],
          }
        : {}),
    },
    include: { category: true },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => null);
  const domain = body?.domain;
  if (!["pharma", "ayurvedic", "veterinary"].includes(domain)) {
    return NextResponse.json({ error: "Invalid product domain." }, { status: 400 });
  }
  const name = String(body?.name || "").trim();
  if (!name) return NextResponse.json({ error: "Product name is required." }, { status: 400 });
  const slug = slugify(String(body?.slug || name));

  const exists = await prisma.product.findUnique({ where: { domain_slug: { domain, slug } } });
  if (exists) {
    return NextResponse.json({ error: `A product with slug "${slug}" already exists in ${domain}.` }, { status: 409 });
  }

  const item = await prisma.product.create({
    data: {
      domain,
      categoryId: body.categoryId || null,
      slug,
      name,
      brandName: body.brandName || null,
      genericName: body.genericName || null,
      shortDescription: String(body.shortDescription || "").trim(),
      description: String(body.description || "").trim(),
      composition: body.composition || null,
      dosageForm: body.dosageForm || null,
      strength: body.strength || null,
      packagingInfo: body.packagingInfo || null,
      manufacturer: body.manufacturer || null,
      sourcingInfo: body.sourcingInfo || null,
      regulatoryInfo: body.regulatoryInfo || null,
      marketsServed: body.marketsServed || null,
      specificationsJson: typeof body.specificationsJson === "string" ? body.specificationsJson : JSON.stringify(body.specificationsJson ?? []),
      coverImageUrl: body.coverImageUrl || null,
      galleryJson: typeof body.galleryJson === "string" ? body.galleryJson : JSON.stringify(body.galleryJson ?? []),
      documentsJson: typeof body.documentsJson === "string" ? body.documentsJson : JSON.stringify(body.documentsJson ?? []),
      status: ["published", "draft", "archived"].includes(body.status) ? body.status : "published",
      isFeatured: Boolean(body.isFeatured),
      sortOrder: Number(body.sortOrder ?? 0),
      seoTitle: body.seoTitle || name,
      seoDescription: body.seoDescription || body.shortDescription || null,
    },
    include: { category: true },
  });

  await logActivity({
    userId: user.id,
    action: "product_created",
    entityType: `product_${domain}`,
    entityId: item.id,
    summary: `Created ${domain} product "${item.name}"`,
  });
  revalidatePublicSite();
  return NextResponse.json({ item }, { status: 201 });
}
