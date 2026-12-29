import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { safeColorHex, sanitizeUrl } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

const brandingSchema = z.object({
  mode: z.enum(["draft", "publish", "discard_draft"]).default("publish"),
  publicBrandName: z.string().trim().min(1).max(120),
  legalCompanyName: z.string().trim().min(1).max(200),
  shortBrandName: z.string().trim().min(1).max(16),
  tagline: z.string().trim().max(300),
  companyDescription: z.string().trim().max(1500),
  primaryLogoUrl: z.string().max(400).optional().nullable(),
  lightLogoUrl: z.string().max(400).optional().nullable(),
  darkLogoUrl: z.string().max(400).optional().nullable(),
  mobileLogoUrl: z.string().max(400).optional().nullable(),
  faviconUrl: z.string().max(400).optional().nullable(),
  defaultOgImageUrl: z.string().max(400).optional().nullable(),
  primaryColor: z.string().max(20),
  secondaryColor: z.string().max(20),
  accentColor: z.string().max(20),
  headingFont: z.string().trim().min(1).max(80),
  bodyFont: z.string().trim().min(1).max(80),
  defaultSeoSiteName: z.string().trim().min(1).max(120),
  translationsJson: z.string().optional(),
});

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_BRANDING);
  if (errorResponse) return errorResponse;

  const branding = await prisma.brandingSetting.findUnique({ where: { id: "default" } });
  return NextResponse.json({ branding });
}

export async function PUT(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_BRANDING);
  if (errorResponse) return errorResponse;

  const raw = await req.json().catch(() => null);
  if (raw?.mode === "discard_draft") {
    const updated = await prisma.brandingSetting.update({
      where: { id: "default" },
      data: { draftJson: null, updatedById: user.id },
    });
    return NextResponse.json({ branding: updated });
  }

  const parsed = brandingSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid branding configuration." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const cleanPayload = {
    publicBrandName: d.publicBrandName,
    legalCompanyName: d.legalCompanyName,
    shortBrandName: d.shortBrandName,
    tagline: d.tagline,
    companyDescription: d.companyDescription,
    primaryLogoUrl: d.primaryLogoUrl ? sanitizeUrl(d.primaryLogoUrl) || null : null,
    lightLogoUrl: d.lightLogoUrl ? sanitizeUrl(d.lightLogoUrl) || null : null,
    darkLogoUrl: d.darkLogoUrl ? sanitizeUrl(d.darkLogoUrl) || null : null,
    mobileLogoUrl: d.mobileLogoUrl ? sanitizeUrl(d.mobileLogoUrl) || null : null,
    faviconUrl: d.faviconUrl ? sanitizeUrl(d.faviconUrl) || null : null,
    defaultOgImageUrl: d.defaultOgImageUrl ? sanitizeUrl(d.defaultOgImageUrl) || null : null,
    primaryColor: safeColorHex(d.primaryColor, "#0F2744"),
    secondaryColor: safeColorHex(d.secondaryColor, "#1E3A5F"),
    accentColor: safeColorHex(d.accentColor, "#B45309"),
    headingFont: d.headingFont,
    bodyFont: d.bodyFont,
    defaultSeoSiteName: d.defaultSeoSiteName,
    translationsJson: d.translationsJson || "{}",
  };

  if (d.mode === "draft") {
    const updated = await prisma.brandingSetting.upsert({
      where: { id: "default" },
      update: { draftJson: JSON.stringify(cleanPayload), updatedById: user.id },
      create: { id: "default", ...cleanPayload, draftJson: JSON.stringify(cleanPayload), updatedById: user.id },
    });
    return NextResponse.json({ branding: updated, mode: "draft" });
  }

  const existing = await prisma.brandingSetting.findUnique({ where: { id: "default" } });
  const updated = await prisma.brandingSetting.upsert({
    where: { id: "default" },
    update: {
      ...cleanPayload,
      draftJson: null,
      version: (existing?.version ?? 0) + 1,
      updatedById: user.id,
    },
    create: {
      id: "default",
      ...cleanPayload,
      draftJson: null,
      version: 1,
      updatedById: user.id,
    },
  });

  await logActivity({
    userId: user.id,
    action: "branding_published",
    entityType: "branding",
    entityId: "default",
    summary: `Published branding update (${cleanPayload.publicBrandName}, v${updated.version})`,
  });

  revalidatePublicSite();
  return NextResponse.json({ branding: updated, mode: "publish" });
}
