import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { ENQUIRY_STATUSES } from "@/lib/constants";

const validStatuses = new Set<string>(ENQUIRY_STATUSES.map((s) => s.value));

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_ENQUIRIES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const item = await prisma.enquiry.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      notes: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });
  if (!item) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });

  const staff = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true, email: true },
  });
  return NextResponse.json({ item, staff });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_ENQUIRIES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const b = await req.json().catch(() => null);
  const status = b?.status && validStatuses.has(b.status) ? String(b.status) : undefined;

  const item = await prisma.enquiry.update({
    where: { id },
    data: {
      ...(status ? { status } : {}),
      ...(b?.assignedToId !== undefined ? { assignedToId: b.assignedToId || null } : {}),
      ...(b?.followUpDate !== undefined ? { followUpDate: b.followUpDate ? new Date(b.followUpDate) : null } : {}),
    },
    include: { assignedTo: { select: { id: true, name: true, email: true } } },
  });

  if (b?.note && String(b.note).trim()) {
    await prisma.enquiryNote.create({
      data: {
        enquiryId: id,
        userId: user.id,
        content: String(b.note).trim().slice(0, 2000),
      },
    });
  }

  await logActivity({
    userId: user.id,
    action: "enquiry_updated",
    entityType: "enquiry",
    entityId: id,
    summary: `Updated enquiry ${item.referenceCode}${status ? ` → ${status}` : ""}`,
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_ENQUIRIES);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.enquiry.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.enquiry.delete({ where: { id } });
  await logActivity({
    userId: user.id,
    action: "enquiry_deleted",
    entityType: "enquiry",
    entityId: id,
    summary: `Deleted enquiry ${existing.referenceCode}`,
  });
  return NextResponse.json({ ok: true });
}
