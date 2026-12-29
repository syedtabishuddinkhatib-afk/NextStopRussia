import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.VIEW_AUDIT_LOGS);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || undefined;

  const items = await prisma.activityLog.findMany({
    where: q
      ? {
          OR: [
            { summary: { contains: q } },
            { action: { contains: q } },
            { entityType: { contains: q } },
          ],
        }
      : undefined,
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ items });
}
