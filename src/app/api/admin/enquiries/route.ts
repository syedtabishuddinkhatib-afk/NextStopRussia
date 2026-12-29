import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_ENQUIRIES);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || undefined;
  const status = searchParams.get("status") || undefined;
  const q = searchParams.get("q")?.trim() || undefined;
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = 25;

  const where = {
    ...(category && category !== "all" ? { category } : {}),
    ...(status && status !== "all" ? { status } : {}),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q } },
            { companyName: { contains: q } },
            { email: { contains: q } },
            { referenceCode: { contains: q } },
            { message: { contains: q } },
          ],
        }
      : {}),
  };

  const [items, total, users] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      include: { assignedTo: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.enquiry.count({ where }),
    prisma.user.findMany({ where: { isActive: true }, select: { id: true, name: true, email: true } }),
  ]);

  return NextResponse.json({ items, total, page, pageSize, users });
}
