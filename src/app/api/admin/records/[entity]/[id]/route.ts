import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS, Permission } from "@/lib/permissions";
import { sanitizeHtml, slugify } from "@/lib/security";
import { revalidatePublicSite } from "@/lib/revalidate";

const ENTITY_PERMISSION: Record<string, Permission> = {
  universities: PERMISSIONS.MANAGE_CATALOGS,
  courses: PERMISSIONS.MANAGE_CATALOGS,
  destinations: PERMISSIONS.MANAGE_CATALOGS,
  "travel-packages": PERMISSIONS.MANAGE_CATALOGS,
  workforce: PERMISSIONS.MANAGE_CATALOGS,
  verticals: PERMISSIONS.MANAGE_PAGES,
  faqs: PERMISSIONS.MANAGE_CATALOGS,
  testimonials: PERMISSIONS.MANAGE_PAGES,
  team: PERMISSIONS.MANAGE_PAGES,
  partners: PERMISSIONS.MANAGE_PAGES,
  posts: PERMISSIONS.MANAGE_BLOG,
  navigation: PERMISSIONS.MANAGE_NAVIGATION,
  "guide-services": PERMISSIONS.MANAGE_CATALOGS,
  "guide-languages": PERMISSIONS.MANAGE_CATALOGS,
  "guide-durations": PERMISSIONS.MANAGE_CATALOGS,
  "guide-profiles": PERMISSIONS.MANAGE_CATALOGS,
};

function str(v: unknown): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

function jsonStr(v: unknown): string | undefined {
  if (v === undefined) return undefined;
  return typeof v === "string" ? v : JSON.stringify(v);
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ entity: string; id: string }> }
) {
  const { entity, id } = await context.params;
  const perm = ENTITY_PERMISSION[entity];
  if (!perm) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });

  const { user, errorResponse } = await requireApiAuth(req, perm);
  if (errorResponse) return errorResponse;

  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    let updated: unknown = null;
    switch (entity) {
      case "universities":
        updated = await prisma.university.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            name: str(b.name) ?? undefined,
            city: str(b.city) ?? undefined,
            country: str(b.country) ?? undefined,
            logoUrl: str(b.logoUrl),
            coverImageUrl: str(b.coverImageUrl),
            shortDescription: b.shortDescription !== undefined ? String(b.shortDescription).trim() : undefined,
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            admissionRequirements: str(b.admissionRequirements),
            applicationProcess: str(b.applicationProcess),
            eligibility: str(b.eligibility),
            documentationGuide: str(b.documentationGuide),
            visaGuide: str(b.visaGuide),
            accommodationGuide: str(b.accommodationGuide),
            preDepartureGuide: str(b.preDepartureGuide),
            supportServices: str(b.supportServices),
            status: b.status,
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            seoTitle: str(b.seoTitle),
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      case "courses":
        updated = await prisma.course.update({
          where: { id },
          data: {
            universityId: str(b.universityId) ?? undefined,
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            name: str(b.name) ?? undefined,
            degreeLevel: str(b.degreeLevel) ?? undefined,
            fieldOfStudy: str(b.fieldOfStudy),
            duration: str(b.duration),
            languageOfInstruction: str(b.languageOfInstruction),
            intakeInfo: str(b.intakeInfo),
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            requirements: str(b.requirements),
            status: b.status,
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
          },
        });
        break;
      case "destinations":
        updated = await prisma.destination.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            name: str(b.name) ?? undefined,
            region: str(b.region),
            shortDescription: b.shortDescription !== undefined ? String(b.shortDescription).trim() : undefined,
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            coverImageUrl: str(b.coverImageUrl),
            highlightsJson: jsonStr(b.highlightsJson),
            bestSeason: str(b.bestSeason),
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
            seoTitle: str(b.seoTitle),
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      case "travel-packages":
        updated = await prisma.travelPackage.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            title: str(b.title) ?? undefined,
            destinationId: str(b.destinationId),
            packageType: str(b.packageType) ?? undefined,
            durationText: str(b.durationText) ?? undefined,
            shortDescription: b.shortDescription !== undefined ? String(b.shortDescription).trim() : undefined,
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            pricingMode: b.pricingMode,
            indicativePrice: b.indicativePrice !== undefined ? (b.indicativePrice ? Number(b.indicativePrice) : null) : undefined,
            currency: str(b.currency) ?? undefined,
            inclusionsJson: jsonStr(b.inclusionsJson),
            exclusionsJson: jsonStr(b.exclusionsJson),
            optionalActivitiesJson: jsonStr(b.optionalActivitiesJson),
            accommodationInfo: str(b.accommodationInfo),
            transportInfo: str(b.transportInfo),
            seasonalInfo: str(b.seasonalInfo),
            itineraryJson: jsonStr(b.itineraryJson),
            galleryJson: jsonStr(b.galleryJson),
            coverImageUrl: str(b.coverImageUrl),
            guideServiceMode: b.guideServiceMode,
            guideServiceNote: str(b.guideServiceNote),
            status: b.status,
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            seoTitle: str(b.seoTitle),
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      case "workforce":
        updated = await prisma.workerCategory.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            title: str(b.title) ?? undefined,
            sector: str(b.sector) ?? undefined,
            shortDescription: b.shortDescription !== undefined ? String(b.shortDescription).trim() : undefined,
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            skillsJson: jsonStr(b.skillsJson),
            experienceRequirements: str(b.experienceRequirements),
            availabilityNote: str(b.availabilityNote),
            coverImageUrl: str(b.coverImageUrl),
            status: b.status,
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
          },
        });
        break;
      case "verticals":
        updated = await prisma.businessVertical.update({
          where: { id },
          data: {
            name: str(b.name) ?? undefined,
            shortDescription: b.shortDescription !== undefined ? String(b.shortDescription).trim() : undefined,
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            icon: str(b.icon) ?? undefined,
            coverImageUrl: str(b.coverImageUrl),
            accentColor: str(b.accentColor) ?? undefined,
            routePath: str(b.routePath) ?? undefined,
            enquiryCategory: str(b.enquiryCategory) ?? undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
          },
        });
        break;
      case "faqs":
        updated = await prisma.faq.update({
          where: { id },
          data: {
            category: str(b.category) ?? undefined,
            question: str(b.question) ?? undefined,
            answer: str(b.answer) ?? undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
          },
        });
        break;
      case "testimonials":
        updated = await prisma.testimonial.update({
          where: { id },
          data: {
            authorName: str(b.authorName) ?? undefined,
            authorRole: str(b.authorRole),
            company: str(b.company),
            category: str(b.category) ?? undefined,
            quote: str(b.quote) ?? undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
          },
        });
        break;
      case "team":
        updated = await prisma.teamMember.update({
          where: { id },
          data: {
            name: str(b.name) ?? undefined,
            role: str(b.role) ?? undefined,
            department: str(b.department),
            bio: str(b.bio),
            photoUrl: str(b.photoUrl),
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
          },
        });
        break;
      case "partners":
        updated = await prisma.partner.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            name: str(b.name) ?? undefined,
            partnerType: str(b.partnerType) ?? undefined,
            businessVertical: str(b.businessVertical) ?? undefined,
            country: str(b.country),
            logoUrl: str(b.logoUrl),
            websiteUrl: str(b.websiteUrl),
            shortDescription: str(b.shortDescription),
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
          },
        });
        break;
      case "posts":
        updated = await prisma.post.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            title: str(b.title) ?? undefined,
            category: str(b.category) ?? undefined,
            excerpt: b.excerpt !== undefined ? String(b.excerpt).trim() : undefined,
            contentHtml: b.contentHtml !== undefined ? sanitizeHtml(String(b.contentHtml)) : undefined,
            coverImageUrl: str(b.coverImageUrl),
            authorName: str(b.authorName),
            status: b.status,
            publishedAt: b.status === "published" ? new Date() : undefined,
            seoTitle: str(b.seoTitle),
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      case "navigation":
        updated = await prisma.navigationItem.update({
          where: { id },
          data: {
            location: str(b.location) ?? undefined,
            label: str(b.label) ?? undefined,
            url: str(b.url) ?? undefined,
            parentId: str(b.parentId),
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
            openInNewTab: b.openInNewTab !== undefined ? Boolean(b.openInNewTab) : undefined,
            translationsJson: jsonStr(b.translationsJson),
          },
        });
        break;
      case "guide-services":
        updated = await prisma.guideService.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            title: str(b.title) ?? undefined,
            shortDescription: b.shortDescription !== undefined ? String(b.shortDescription).trim() : undefined,
            description: b.description !== undefined ? String(b.description).trim() : undefined,
            highlightsJson: jsonStr(b.highlightsJson),
            coverImageUrl: str(b.coverImageUrl),
            isPrivateAvailable: b.isPrivateAvailable !== undefined ? Boolean(b.isPrivateAvailable) : undefined,
            isGroupAvailable: b.isGroupAvailable !== undefined ? Boolean(b.isGroupAvailable) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
          },
        });
        break;
      case "guide-languages":
        updated = await prisma.guideLanguage.update({
          where: { id },
          data: {
            code: b.code ? slugify(String(b.code)).slice(0, 12) : undefined,
            name: str(b.name) ?? undefined,
            nativeName: str(b.nativeName),
            isAvailable: b.isAvailable !== undefined ? Boolean(b.isAvailable) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
          },
        });
        break;
      case "guide-durations":
        updated = await prisma.guideDuration.update({
          where: { id },
          data: {
            slug: b.slug ? slugify(String(b.slug)) : undefined,
            label: str(b.label) ?? undefined,
            durationHint: str(b.durationHint),
            pricingType: b.pricingType,
            price: b.price !== undefined ? (b.price === "" || b.price === null ? null : Number(b.price)) : undefined,
            currency: str(b.currency) ?? undefined,
            showPricePublicly: b.showPricePublicly !== undefined ? Boolean(b.showPricePublicly) : undefined,
            isVisible: b.isVisible !== undefined ? Boolean(b.isVisible) : undefined,
            sortOrder: b.sortOrder !== undefined ? Number(b.sortOrder) : undefined,
          },
        });
        break;
      case "guide-profiles":
        updated = await prisma.guideProfile.update({
          where: { id },
          data: {
            name: str(b.name) ?? undefined,
            city: str(b.city) ?? undefined,
            languagesJson: jsonStr(b.languagesJson),
            serviceTypesJson: jsonStr(b.serviceTypesJson),
            isPrivate: b.isPrivate !== undefined ? Boolean(b.isPrivate) : undefined,
            isGroup: b.isGroup !== undefined ? Boolean(b.isGroup) : undefined,
            isActive: b.isActive !== undefined ? Boolean(b.isActive) : undefined,
            notes: str(b.notes),
          },
        });
        break;
    }

    await logActivity({
      userId: user.id,
      action: `${entity}_updated`,
      entityType: entity,
      entityId: id,
      summary: `Updated ${entity} record ${id}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json({ error: "Could not update record." }, { status: 400 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ entity: string; id: string }> }
) {
  const { entity, id } = await context.params;
  const perm = ENTITY_PERMISSION[entity];
  if (!perm) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });

  const { user, errorResponse } = await requireApiAuth(req, perm);
  if (errorResponse) return errorResponse;

  switch (entity) {
    case "universities":
      await prisma.university.delete({ where: { id } });
      break;
    case "courses":
      await prisma.course.delete({ where: { id } });
      break;
    case "destinations":
      await prisma.destination.delete({ where: { id } });
      break;
    case "travel-packages":
      await prisma.travelPackage.delete({ where: { id } });
      break;
    case "workforce":
      await prisma.workerCategory.delete({ where: { id } });
      break;
    case "verticals":
      await prisma.businessVertical.delete({ where: { id } });
      break;
    case "faqs":
      await prisma.faq.delete({ where: { id } });
      break;
    case "testimonials":
      await prisma.testimonial.delete({ where: { id } });
      break;
    case "team":
      await prisma.teamMember.delete({ where: { id } });
      break;
    case "partners":
      await prisma.partner.delete({ where: { id } });
      break;
    case "posts":
      await prisma.post.delete({ where: { id } });
      break;
    case "navigation":
      await prisma.navigationItem.delete({ where: { id } });
      break;
    case "guide-services":
      await prisma.guideService.delete({ where: { id } });
      break;
    case "guide-languages":
      await prisma.guideLanguage.delete({ where: { id } });
      break;
    case "guide-durations":
      await prisma.guideDuration.delete({ where: { id } });
      break;
    case "guide-profiles":
      await prisma.guideProfile.delete({ where: { id } });
      break;
  }

  await logActivity({
    userId: user.id,
    action: `${entity}_deleted`,
    entityType: entity,
    entityId: id,
    summary: `Deleted ${entity} record ${id}`,
  });
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
