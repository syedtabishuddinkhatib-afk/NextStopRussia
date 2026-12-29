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

function str(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

function jsonStr(v: unknown, fallback = "[]"): string {
  if (typeof v === "string") return v;
  if (v === undefined || v === null) return fallback;
  return JSON.stringify(v);
}

export async function GET(
  req: Request,
  context: { params: Promise<{ entity: string }> }
) {
  const { entity } = await context.params;
  const perm = ENTITY_PERMISSION[entity];
  if (!perm) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });

  const { errorResponse } = await requireApiAuth(req, perm);
  if (errorResponse) return errorResponse;

  switch (entity) {
    case "universities": {
      const items = await prisma.university.findMany({
        include: { _count: { select: { courses: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "courses": {
      const universityId = new URL(req.url).searchParams.get("universityId") || undefined;
      const items = await prisma.course.findMany({
        where: universityId ? { universityId } : undefined,
        include: { university: { select: { id: true, name: true, city: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "destinations": {
      const items = await prisma.destination.findMany({
        include: { _count: { select: { packages: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "travel-packages": {
      const items = await prisma.travelPackage.findMany({
        include: { destination: { select: { id: true, name: true } } },
        orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      });
      return NextResponse.json({ items });
    }
    case "workforce": {
      const items = await prisma.workerCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "verticals": {
      const items = await prisma.businessVertical.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "faqs": {
      const items = await prisma.faq.findMany({
        orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "testimonials": {
      const items = await prisma.testimonial.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      });
      return NextResponse.json({ items });
    }
    case "team": {
      const items = await prisma.teamMember.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "partners": {
      const items = await prisma.partner.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "posts": {
      const items = await prisma.post.findMany({
        orderBy: [{ updatedAt: "desc" }],
      });
      return NextResponse.json({ items });
    }
    case "navigation": {
      const items = await prisma.navigationItem.findMany({
        orderBy: [{ location: "asc" }, { sortOrder: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "guide-services": {
      const items = await prisma.guideService.findMany({
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "guide-languages": {
      const [langs, profiles] = await Promise.all([
        prisma.guideLanguage.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
        prisma.guideProfile.findMany({ where: { isActive: true }, select: { languagesJson: true } }),
      ]);
      const items = langs.map((l) => {
        const count = profiles.filter((p) => {
          try {
            const arr = JSON.parse(p.languagesJson) as string[];
            return arr.some((x) => x.toLowerCase() === l.name.toLowerCase() || x.toLowerCase() === l.code.toLowerCase());
          } catch {
            return false;
          }
        }).length;
        return { ...l, activeGuideCount: count };
      });
      return NextResponse.json({ items });
    }
    case "guide-durations": {
      const items = await prisma.guideDuration.findMany({
        orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "guide-profiles": {
      const items = await prisma.guideProfile.findMany({
        orderBy: [{ isActive: "desc" }, { city: "asc" }, { name: "asc" }],
      });
      return NextResponse.json({ items });
    }
    default:
      return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ entity: string }> }
) {
  const { entity } = await context.params;
  const perm = ENTITY_PERMISSION[entity];
  if (!perm) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });

  const { user, errorResponse } = await requireApiAuth(req, perm);
  if (errorResponse) return errorResponse;

  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    let created: { id: string } | null = null;
    switch (entity) {
      case "universities": {
        const name = str(b.name);
        if (!name) return NextResponse.json({ error: "University name is required." }, { status: 400 });
        created = await prisma.university.create({
          data: {
            slug: slugify(str(b.slug) || name),
            name,
            city: str(b.city) || "Russia",
            country: str(b.country) || "Russia",
            logoUrl: str(b.logoUrl),
            coverImageUrl: str(b.coverImageUrl),
            shortDescription: str(b.shortDescription) || "",
            description: str(b.description) || "",
            admissionRequirements: str(b.admissionRequirements),
            applicationProcess: str(b.applicationProcess),
            eligibility: str(b.eligibility),
            documentationGuide: str(b.documentationGuide),
            visaGuide: str(b.visaGuide),
            accommodationGuide: str(b.accommodationGuide),
            preDepartureGuide: str(b.preDepartureGuide),
            supportServices: str(b.supportServices),
            status: ["published", "draft", "archived"].includes(b.status) ? b.status : "published",
            isFeatured: Boolean(b.isFeatured),
            sortOrder: Number(b.sortOrder ?? 0),
            seoTitle: str(b.seoTitle) || name,
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      }
      case "courses": {
        const name = str(b.name);
        const universityId = str(b.universityId);
        if (!name || !universityId) {
          return NextResponse.json({ error: "Course name and university are required." }, { status: 400 });
        }
        created = await prisma.course.create({
          data: {
            universityId,
            slug: slugify(str(b.slug) || name),
            name,
            degreeLevel: str(b.degreeLevel) || "Bachelor",
            fieldOfStudy: str(b.fieldOfStudy),
            duration: str(b.duration),
            languageOfInstruction: str(b.languageOfInstruction),
            intakeInfo: str(b.intakeInfo),
            description: str(b.description) || "",
            requirements: str(b.requirements),
            status: ["published", "draft", "archived"].includes(b.status) ? b.status : "published",
            isFeatured: Boolean(b.isFeatured),
            sortOrder: Number(b.sortOrder ?? 0),
          },
        });
        break;
      }
      case "destinations": {
        const name = str(b.name);
        if (!name) return NextResponse.json({ error: "Destination name is required." }, { status: 400 });
        created = await prisma.destination.create({
          data: {
            slug: slugify(str(b.slug) || name),
            name,
            region: str(b.region),
            shortDescription: str(b.shortDescription) || "",
            description: str(b.description) || "",
            coverImageUrl: str(b.coverImageUrl),
            highlightsJson: jsonStr(b.highlightsJson, "[]"),
            bestSeason: str(b.bestSeason),
            sortOrder: Number(b.sortOrder ?? 0),
            isVisible: b.isVisible !== false,
            seoTitle: str(b.seoTitle) || name,
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      }
      case "travel-packages": {
        const title = str(b.title);
        if (!title) return NextResponse.json({ error: "Package title is required." }, { status: 400 });
        created = await prisma.travelPackage.create({
          data: {
            slug: slugify(str(b.slug) || title),
            title,
            destinationId: str(b.destinationId),
            packageType: str(b.packageType) || "combined",
            durationText: str(b.durationText) || "Customisable",
            shortDescription: str(b.shortDescription) || "",
            description: str(b.description) || "",
            pricingMode: b.pricingMode === "indicative" ? "indicative" : "quote",
            indicativePrice: b.indicativePrice ? Number(b.indicativePrice) : null,
            currency: str(b.currency) || "USD",
            inclusionsJson: jsonStr(b.inclusionsJson, "[]"),
            exclusionsJson: jsonStr(b.exclusionsJson, "[]"),
            optionalActivitiesJson: jsonStr(b.optionalActivitiesJson, "[]"),
            accommodationInfo: str(b.accommodationInfo),
            transportInfo: str(b.transportInfo),
            seasonalInfo: str(b.seasonalInfo),
            itineraryJson: jsonStr(b.itineraryJson, "[]"),
            galleryJson: jsonStr(b.galleryJson, "[]"),
            coverImageUrl: str(b.coverImageUrl),
            guideServiceMode: ["included", "optional_paid", "separate_quote", "unavailable"].includes(b.guideServiceMode)
              ? b.guideServiceMode
              : "separate_quote",
            guideServiceNote: str(b.guideServiceNote),
            status: ["active", "unavailable", "draft", "archived"].includes(b.status) ? b.status : "active",
            isFeatured: Boolean(b.isFeatured),
            sortOrder: Number(b.sortOrder ?? 0),
            seoTitle: str(b.seoTitle) || title,
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      }
      case "workforce": {
        const title = str(b.title);
        if (!title) return NextResponse.json({ error: "Worker category title is required." }, { status: 400 });
        created = await prisma.workerCategory.create({
          data: {
            slug: slugify(str(b.slug) || title),
            title,
            sector: str(b.sector) || "Construction",
            shortDescription: str(b.shortDescription) || "",
            description: str(b.description) || "",
            skillsJson: jsonStr(b.skillsJson, "[]"),
            experienceRequirements: str(b.experienceRequirements),
            availabilityNote: str(b.availabilityNote),
            coverImageUrl: str(b.coverImageUrl),
            status: ["published", "draft", "archived"].includes(b.status) ? b.status : "published",
            isFeatured: Boolean(b.isFeatured),
            sortOrder: Number(b.sortOrder ?? 0),
          },
        });
        break;
      }
      case "faqs": {
        const question = str(b.question);
        const answer = str(b.answer);
        if (!question || !answer) return NextResponse.json({ error: "Question and answer are required." }, { status: 400 });
        created = await prisma.faq.create({
          data: {
            category: str(b.category) || "general",
            question,
            answer,
            sortOrder: Number(b.sortOrder ?? 0),
            isVisible: b.isVisible !== false,
          },
        });
        break;
      }
      case "testimonials": {
        const authorName = str(b.authorName);
        const quote = str(b.quote);
        if (!authorName || !quote) return NextResponse.json({ error: "Author and quote are required." }, { status: 400 });
        created = await prisma.testimonial.create({
          data: {
            authorName,
            authorRole: str(b.authorRole),
            company: str(b.company),
            category: str(b.category) || "general",
            quote,
            sortOrder: Number(b.sortOrder ?? 0),
            isVisible: b.isVisible !== false,
          },
        });
        break;
      }
      case "team": {
        const name = str(b.name);
        const role = str(b.role);
        if (!name || !role) return NextResponse.json({ error: "Name and role are required." }, { status: 400 });
        created = await prisma.teamMember.create({
          data: {
            name,
            role,
            department: str(b.department),
            bio: str(b.bio),
            photoUrl: str(b.photoUrl),
            sortOrder: Number(b.sortOrder ?? 0),
            isVisible: b.isVisible !== false,
          },
        });
        break;
      }
      case "partners": {
        const name = str(b.name);
        if (!name) return NextResponse.json({ error: "Partner / brand name is required." }, { status: 400 });
        created = await prisma.partner.create({
          data: {
            slug: slugify(str(b.slug) || name),
            name,
            partnerType: str(b.partnerType) || "partner",
            businessVertical: str(b.businessVertical) || "all",
            country: str(b.country),
            logoUrl: str(b.logoUrl),
            websiteUrl: str(b.websiteUrl),
            shortDescription: str(b.shortDescription),
            isFeatured: b.isFeatured !== false,
            isVisible: b.isVisible !== false,
            sortOrder: Number(b.sortOrder ?? 0),
          },
        });
        break;
      }
      case "posts": {
        const title = str(b.title);
        if (!title) return NextResponse.json({ error: "Article title is required." }, { status: 400 });
        const status = ["draft", "published", "archived"].includes(b.status) ? b.status : "draft";
        created = await prisma.post.create({
          data: {
            slug: slugify(str(b.slug) || title),
            title,
            category: str(b.category) || "company-news",
            excerpt: str(b.excerpt) || "",
            contentHtml: sanitizeHtml(str(b.contentHtml) || ""),
            coverImageUrl: str(b.coverImageUrl),
            authorName: str(b.authorName) || user.name,
            status,
            publishedAt: status === "published" ? new Date() : null,
            seoTitle: str(b.seoTitle) || title,
            seoDescription: str(b.seoDescription),
          },
        });
        break;
      }
      case "navigation": {
        const label = str(b.label);
        const url = str(b.url);
        if (!label || !url) return NextResponse.json({ error: "Label and URL are required." }, { status: 400 });
        created = await prisma.navigationItem.create({
          data: {
            location: str(b.location) || "header",
            label,
            url,
            parentId: str(b.parentId),
            sortOrder: Number(b.sortOrder ?? 0),
            isVisible: b.isVisible !== false,
            openInNewTab: Boolean(b.openInNewTab),
            translationsJson: jsonStr(b.translationsJson, "{}"),
          },
        });
        break;
      }
      case "guide-services": {
        const title = str(b.title);
        if (!title) return NextResponse.json({ error: "Service title is required." }, { status: 400 });
        created = await prisma.guideService.create({
          data: {
            slug: slugify(str(b.slug) || title),
            title,
            shortDescription: str(b.shortDescription) || "",
            description: str(b.description) || "",
            highlightsJson: jsonStr(b.highlightsJson, "[]"),
            coverImageUrl: str(b.coverImageUrl),
            isPrivateAvailable: b.isPrivateAvailable !== false,
            isGroupAvailable: b.isGroupAvailable !== false,
            isVisible: b.isVisible !== false,
            sortOrder: Number(b.sortOrder ?? 0),
          },
        });
        break;
      }
      case "guide-languages": {
        const name = str(b.name);
        if (!name) return NextResponse.json({ error: "Language name is required." }, { status: 400 });
        created = await prisma.guideLanguage.create({
          data: {
            code: slugify(str(b.code) || name).slice(0, 12),
            name,
            nativeName: str(b.nativeName),
            isAvailable: Boolean(b.isAvailable),
            sortOrder: Number(b.sortOrder ?? 0),
          },
        });
        break;
      }
      case "guide-durations": {
        const label = str(b.label);
        if (!label) return NextResponse.json({ error: "Duration label is required." }, { status: 400 });
        created = await prisma.guideDuration.create({
          data: {
            slug: slugify(str(b.slug) || label),
            label,
            durationHint: str(b.durationHint),
            pricingType: ["hourly", "half_day", "full_day", "multi_day", "custom_quote"].includes(b.pricingType)
              ? b.pricingType
              : "custom_quote",
            price: b.price !== undefined && b.price !== "" && b.price !== null ? Number(b.price) : null,
            currency: str(b.currency) || "USD",
            showPricePublicly: Boolean(b.showPricePublicly),
            isVisible: b.isVisible !== false,
            sortOrder: Number(b.sortOrder ?? 0),
          },
        });
        break;
      }
      case "guide-profiles": {
        const name = str(b.name);
        const city = str(b.city);
        if (!name || !city) return NextResponse.json({ error: "Guide name and city are required." }, { status: 400 });
        created = await prisma.guideProfile.create({
          data: {
            name,
            city,
            languagesJson: jsonStr(b.languagesJson, "[]"),
            serviceTypesJson: jsonStr(b.serviceTypesJson, "[]"),
            isPrivate: b.isPrivate !== false,
            isGroup: b.isGroup !== false,
            isActive: b.isActive !== false,
            notes: str(b.notes),
          },
        });
        break;
      }
      case "verticals": {
        const name = str(b.name);
        const routePath = str(b.routePath);
        if (!name || !routePath) return NextResponse.json({ error: "Name and route path are required." }, { status: 400 });
        created = await prisma.businessVertical.create({
          data: {
            slug: slugify(str(b.slug) || name),
            name,
            shortDescription: str(b.shortDescription) || "",
            description: str(b.description) || "",
            icon: str(b.icon) || "Globe",
            coverImageUrl: str(b.coverImageUrl),
            accentColor: str(b.accentColor) || "#0F2744",
            routePath,
            enquiryCategory: str(b.enquiryCategory) || "general",
            sortOrder: Number(b.sortOrder ?? 0),
            isVisible: b.isVisible !== false,
            isFeatured: b.isFeatured !== false,
          },
        });
        break;
      }
    }

    await logActivity({
      userId: user.id,
      action: `${entity}_created`,
      entityType: entity,
      entityId: created?.id ?? null,
      summary: `Created ${entity} record`,
    });
    revalidatePublicSite();
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Database error";
    if (message.includes("Unique constraint")) {
      return NextResponse.json({ error: "A record with that unique slug already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create record. Please check your inputs." }, { status: 400 });
  }
}
