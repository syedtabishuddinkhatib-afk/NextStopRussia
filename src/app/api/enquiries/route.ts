import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  generateReferenceCode,
  getClientIp,
  sha256,
  verifySameOrigin,
} from "@/lib/security";
import { sendEnquiryNotifications } from "@/lib/email";
import { ENQUIRY_CATEGORIES } from "@/lib/constants";

const validCategories = new Set(ENQUIRY_CATEGORIES.map((c) => c.value));

const enquirySchema = z.object({
  category: z.string().min(2).max(50),
  fullName: z.string().trim().min(2, "Full name is required.").max(140),
  companyName: z.string().trim().max(180).optional().nullable(),
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  phone: z.string().trim().max(60).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  subject: z.string().trim().max(200).optional().nullable(),
  message: z.string().trim().max(4000).optional().nullable(),
  payload: z.record(z.string(), z.unknown()).optional(),
  sourcePath: z.string().max(300).optional().nullable(),
  relatedEntityType: z.string().max(60).optional().nullable(),
  relatedEntityId: z.string().max(100).optional().nullable(),
  attachmentPath: z.string().max(160).optional().nullable(),
  attachmentName: z.string().max(160).optional().nullable(),
  privacyConsent: z.boolean().refine((v) => v === true, {
    message: "Please confirm privacy consent before submitting.",
  }),
  // Honeypot anti-spam trap (must be empty)
  website: z.string().optional(),
});

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const maxReqs = Number(process.env.RATE_LIMIT_ENQUIRY_MAX || 12);
  const limit = checkRateLimit(`enquiry:${ip}`, maxReqs, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many submissions. Please try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const rawBody = await req.json().catch(() => null);
  const parsed = enquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Please check all required fields.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const data = parsed.data;
  // Silently accept honeypot bot submissions without storing or emailing
  if (data.website && data.website.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      referenceCode: generateReferenceCode("REF"),
      message: "Thank you. Your enquiry has been received.",
    });
  }

  if (!validCategories.has(data.category)) {
    return NextResponse.json({ error: "Invalid enquiry category." }, { status: 400 });
  }

  const cleanEmail = data.email.toLowerCase();
  const dedupeHash = sha256(`${cleanEmail}|${data.category}|${(data.message || "").slice(0, 200)}`);

  // Duplicate submission suppression (5 minutes)
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const duplicate = await prisma.enquiry.findFirst({
    where: {
      dedupeHash,
      createdAt: { gt: fiveMinutesAgo },
    },
  });
  if (duplicate) {
    return NextResponse.json({
      ok: true,
      referenceCode: duplicate.referenceCode,
      duplicate: true,
      message: "We already received a very similar enquiry moments ago. Please keep your reference code.",
    });
  }

  // Keep payload keys bounded & string-sanitized
  const safePayload: Record<string, string> = {};
  if (data.payload) {
    for (const [key, val] of Object.entries(data.payload).slice(0, 20)) {
      if (val !== null && val !== undefined && String(val).trim() !== "") {
        safePayload[key.slice(0, 60)] = String(val).trim().slice(0, 1000);
      }
    }
  }

  const validAttachmentPath =
    data.attachmentPath && /^itin-[0-9]+-[a-f0-9]+\.(pdf|png|jpg|webp)$/.test(data.attachmentPath)
      ? data.attachmentPath
      : null;

  const referenceCode = generateReferenceCode(data.category === "guide_assistance" ? "GDE" : "ENQ");
  const created = await prisma.enquiry.create({
    data: {
      referenceCode,
      category: data.category,
      status: "new",
      fullName: data.fullName,
      companyName: data.companyName || null,
      email: cleanEmail,
      phone: data.phone || null,
      country: data.country || null,
      subject: data.subject || null,
      message: data.message || null,
      payloadJson: JSON.stringify(safePayload),
      sourcePath: data.sourcePath || null,
      relatedEntityType: data.relatedEntityType || null,
      relatedEntityId: data.relatedEntityId || null,
      attachmentPath: validAttachmentPath,
      attachmentName: validAttachmentPath ? data.attachmentName || validAttachmentPath : null,
      privacyConsent: true,
      ipHash: sha256(ip),
      dedupeHash,
    },
  });

  // Trigger email notifications asynchronously (errors handled gracefully inside)
  await sendEnquiryNotifications({
    referenceCode: created.referenceCode,
    category: created.category,
    fullName: created.fullName,
    companyName: created.companyName,
    email: created.email,
    phone: created.phone,
    country: created.country,
    message: created.message,
    payload: safePayload,
  }).catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      id: created.id,
      referenceCode: created.referenceCode,
      message: "Thank you. Your enquiry has been recorded and routed to the relevant team.",
    },
    { status: 201 }
  );
}
