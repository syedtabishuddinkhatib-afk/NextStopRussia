import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { escapeCsvCell } from "@/lib/security";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_ENQUIRIES);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || undefined;
  const status = searchParams.get("status") || undefined;

  const rows = await prisma.enquiry.findMany({
    where: {
      ...(category && category !== "all" ? { category } : {}),
      ...(status && status !== "all" ? { status } : {}),
    },
    include: { assignedTo: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  const headers = [
    "Reference",
    "Date",
    "Category",
    "Status",
    "Full Name",
    "Company",
    "Email",
    "Phone",
    "Country",
    "Assigned To",
    "Message",
    "Extra Fields",
  ];
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.referenceCode,
        r.createdAt.toISOString(),
        r.category,
        r.status,
        r.fullName,
        r.companyName ?? "",
        r.email,
        r.phone ?? "",
        r.country ?? "",
        r.assignedTo?.name ?? "",
        r.message ?? "",
        r.payloadJson,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-export-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
