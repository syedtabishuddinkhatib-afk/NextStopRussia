import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  // Strict filename allowlist preventing path traversal and script serving
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
    return new NextResponse("Not Found", { status: 404 });
  }
  const ext = path.extname(filename).toLowerCase();
  const mimeType = MIME_BY_EXT[ext];
  if (!mimeType) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
  const fullPath = path.resolve(uploadDir, filename);
  if (!fullPath.startsWith(uploadDir + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  try {
    const fileBuffer = await fs.readFile(fullPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
