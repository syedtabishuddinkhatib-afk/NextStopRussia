import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { slugify } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;
  const domain = new URL(req.url).searchParams.get("domain");
  const items = await prisma.productCategory.findMany({
    where: domain ? { domain } : undefined,
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;
  const body = await req.json().catch(() => null);
  if (!["pharma", "ayurvedic", "veterinary"].includes(body?.domain) || !body?.name) {
    return NextResponse.json({ error: "Domain and category name are required." }, { status: 400 });
  }
  const slug = slugify(String(body.slug || body.name));
  const item = await prisma.productCategory.create({
    data: {
      domain: body.domain,
      slug,
      name: String(body.name).trim(),
      description: body.description || null,
      imageUrl: body.imageUrl || null,
      sortOrder: Number(body.sortOrder ?? 0),
      isVisible: body.isVisible !== false,
    },
  });
  await logActivity({ userId: user.id, action: "product_category_created", entityType: "product_category", entityId: item.id, summary: `Created ${item.domain} category "${item.name}"` });
  revalidatePublicSite();
  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_CATALOGS);
  if (errorResponse) return errorResponse;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.productCategory.delete({ where: { id } });
  await logActivity({ userId: user.id, action: "product_category_deleted", entityType: "product_category", entityId: id, summary: `Deleted product category ${id}` });
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
