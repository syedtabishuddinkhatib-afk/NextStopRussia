import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};

export async function GET(
  req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_ENQUIRIES);
  if (errorResponse) return errorResponse;

  const { filename } = await context.params;
  if (!/^itin-[0-9]+-[a-f0-9]+\.(pdf|png|jpg|webp)$/.test(filename)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const attachDir = path.resolve(path.join(process.cwd(), "storage", "attachments"));
  const fullPath = path.resolve(attachDir, filename);
  if (!fullPath.startsWith(attachDir + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  try {
    const buf = await fs.readFile(fullPath);
    const ext = path.extname(filename).toLowerCase();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store, private",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
