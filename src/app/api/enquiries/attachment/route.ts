import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/security";
import { checkStorageQuota } from "@/lib/storage-quota";

const ALLOWED_TYPES = new Map<string, string>([
  ["application/pdf", ".pdf"],
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/webp", ".webp"],
]);

function checkMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "application/pdf") return buf.slice(0, 5).toString("ascii") === "%PDF-";
  if (mime === "image/png") return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === "image/webp")
    return buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP";
  return false;
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`attachment:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many uploads. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please select an itinerary file to attach." }, { status: 400 });
  }

  const maxBytes = 5 * 1024 * 1024; // 5 MB strict cap
  if (file.size === 0 || file.size > maxBytes) {
    return NextResponse.json({ error: "Attachment must be under 5 MB." }, { status: 400 });
  }

  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json(
      { error: "Only PDF, JPG, PNG, or WebP travel itinerary files are allowed." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!checkMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: "File contents do not match the declared file type." },
      { status: 400 }
    );
  }

  const attachDir = path.resolve(path.join(process.cwd(), "storage", "attachments"));
  await fs.mkdir(attachDir, { recursive: true });

  const maxAttachMb = Number(process.env.MAX_ATTACHMENTS_STORAGE_MB || 1024);
  const quota = await checkStorageQuota({
    dirPath: attachDir,
    incomingBytes: buffer.length,
    maxTotalMb: maxAttachMb,
  });
  if (!quota.allowed) {
    return NextResponse.json(
      { error: "Temporary attachment storage limit reached. Please submit without an attachment or email our team directly." },
      { status: 507 }
    );
  }

  const safeName = `itin-${Date.now()}-${crypto.randomBytes(10).toString("hex")}${ext}`;
  const fullPath = path.join(attachDir, safeName);
  await fs.writeFile(fullPath, buffer);

  return NextResponse.json(
    {
      ok: true,
      attachmentPath: safeName,
      attachmentName: file.name.slice(0, 140),
    },
    { status: 201 }
  );
}
