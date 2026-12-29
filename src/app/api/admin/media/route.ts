import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { checkStorageQuota } from "@/lib/storage-quota";

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
const DOC_MIMES = new Set(["application/pdf"]);

function hasValidMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/png") return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === "image/gif") return buf.slice(0, 3).toString("ascii") === "GIF";
  if (mime === "image/webp")
    return buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP";
  if (mime === "image/avif") return buf.slice(4, 8).toString("ascii") === "ftyp";
  if (mime === "application/pdf") return buf.slice(0, 5).toString("ascii") === "%PDF-";
  return false;
}

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_MEDIA);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const folder = searchParams.get("folder") || undefined;
  const q = searchParams.get("q")?.trim() || undefined;
  const type = searchParams.get("type") || undefined;

  const items = await prisma.mediaAsset.findMany({
    where: {
      ...(folder && folder !== "all" ? { folder } : {}),
      ...(type === "images" ? { isDocument: false } : type === "documents" ? { isDocument: true } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { originalName: { contains: q } },
              { altText: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_MEDIA);
  if (errorResponse) return errorResponse;

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid multipart form upload." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please select a file to upload." }, { status: 400 });
  }

  const maxBytes = Number(process.env.MAX_UPLOAD_MB || 10) * 1024 * 1024;
  if (file.size === 0 || file.size > maxBytes) {
    return NextResponse.json(
      { error: `File must be between 1 byte and ${process.env.MAX_UPLOAD_MB || 10} MB.` },
      { status: 400 }
    );
  }

  const isImage = IMAGE_MIMES.has(file.type);
  const isDoc = DOC_MIMES.has(file.type);
  if (!isImage && !isDoc) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP, GIF, AVIF images and PDF documents are allowed." },
      { status: 400 }
    );
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidMagicBytes(rawBuffer, file.type)) {
    return NextResponse.json(
      { error: "File contents do not match the declared file type." },
      { status: 400 }
    );
  }

  const folderRaw = String(formData.get("folder") || "general")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40) || "general";
  const altText = String(formData.get("altText") || "").trim().slice(0, 250);
  const title = String(formData.get("title") || file.name.replace(/\.[^.]+$/, "")).trim().slice(0, 180);
  const description = String(formData.get("description") || "").trim().slice(0, 500) || null;

  const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  const maxTotalUploadsMb = Number(process.env.MAX_UPLOADS_STORAGE_MB || 3072);
  const quota = await checkStorageQuota({
    dirPath: uploadDir,
    incomingBytes: rawBuffer.length,
    maxTotalMb: maxTotalUploadsMb,
  });
  if (!quota.allowed) {
    return NextResponse.json(
      { error: `Media storage quota reached (${maxTotalUploadsMb} MB). Delete unused files before uploading more.` },
      { status: 507 }
    );
  }

  const idToken = crypto.randomBytes(10).toString("hex");
  let filename = "";
  let outBuffer: Buffer = rawBuffer;
  let mimeType = file.type;
  let width: number | null = null;
  let height: number | null = null;

  if (isImage) {
    try {
      const pipeline = sharp(rawBuffer).rotate().resize({
        width: 1920,
        height: 1920,
        fit: "inside",
        withoutEnlargement: true,
      });
      const processed = await pipeline.webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      outBuffer = processed.data;
      width = processed.info.width;
      height = processed.info.height;
      mimeType = "image/webp";
      filename = `${Date.now()}-${idToken}.webp`;
    } catch {
      return NextResponse.json({ error: "Could not process image file." }, { status: 400 });
    }
  } else {
    filename = `${Date.now()}-${idToken}.pdf`;
  }

  const storagePath = path.join(uploadDir, filename);
  await fs.writeFile(storagePath, outBuffer);
  const url = `/uploads/${filename}`;

  const asset = await prisma.mediaAsset.create({
    data: {
      filename,
      originalName: file.name.slice(0, 200),
      storagePath: filename,
      url,
      mimeType,
      sizeBytes: outBuffer.length,
      width,
      height,
      altText,
      title,
      description,
      folder: folderRaw,
      isDocument: isDoc,
      uploadedById: user.id,
    },
  });

  await logActivity({
    userId: user.id,
    action: "media_uploaded",
    entityType: "media",
    entityId: asset.id,
    summary: `Uploaded ${asset.originalName} (${asset.folder})`,
  });

  return NextResponse.json({ item: asset }, { status: 201 });
}
