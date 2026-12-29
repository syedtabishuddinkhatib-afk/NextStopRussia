import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.VIEW_DASHBOARD);
  if (errorResponse) return errorResponse;

  const [
    totalEnquiries,
    newEnquiries,
    pendingEnquiries,
    enquiriesByCategory,
    recentEnquiries,
    publishedProducts,
    publishedPackages,
    universitiesCount,
    recentPages,
    recentLogs,
  ] = await Promise.all([
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "new" } }),
    prisma.enquiry.count({ where: { status: { in: ["in_progress", "contacted", "follow_up"] } } }),
    prisma.enquiry.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.product.count({ where: { status: "published" } }),
    prisma.travelPackage.count({ where: { status: "active" } }),
    prisma.university.count({ where: { status: "published" } }),
    prisma.page.findMany({ orderBy: { updatedAt: "desc" }, take: 6, select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { user: { select: { name: true, email: true } } },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalEnquiries,
      newEnquiries,
      pendingEnquiries,
      publishedProducts,
      publishedPackages,
      universitiesCount,
    },
    enquiriesByCategory: enquiriesByCategory.map((e) => ({
      category: e.category,
      count: e._count._all,
    })),
    recentEnquiries,
    recentPages,
    recentLogs,
  });
}
