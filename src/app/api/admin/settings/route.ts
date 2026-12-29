import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/data";
import { isSmtpConfigured } from "@/lib/email";
import { revalidatePublicSite } from "@/lib/revalidate";

const ALLOWED_KEYS = new Set(["contact", "social", "footer", "seo", "emailRouting", "privacy"]);

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_SETTINGS);
  if (errorResponse) return errorResponse;

  const settings = await getSiteSettings();
  return NextResponse.json({
    settings,
    smtpConfigured: isSmtpConfigured(),
  });
}

export async function PUT(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_SETTINGS);
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
  }

  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (!ALLOWED_KEYS.has(key) || typeof value !== "object" || value === null) continue;
    await prisma.siteSetting.upsert({
      where: { key },
      update: { valueJson: JSON.stringify(value) },
      create: { key, group: key, valueJson: JSON.stringify(value) },
    });
  }

  await logActivity({
    userId: user.id,
    action: "settings_updated",
    entityType: "settings",
    summary: `Updated site settings (${Object.keys(body).filter((k) => ALLOWED_KEYS.has(k)).join(", ")})`,
  });

  revalidatePublicSite();
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}
