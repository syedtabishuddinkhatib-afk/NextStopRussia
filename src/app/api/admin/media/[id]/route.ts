import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";

const updateSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  altText: z.string().trim().max(250).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  folder: z.string().trim().max(40).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_MEDIA);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid media update." }, { status: 400 });
  }

  const item = await prisma.mediaAsset.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.altText !== undefined ? { altText: parsed.data.altText } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.folder !== undefined
        ? { folder: parsed.data.folder.toLowerCase().replace(/[^a-z0-9_-]/g, "") || "general" }
        : {}),
    },
  });

  await logActivity({
    userId: user.id,
    action: "media_updated",
    entityType: "media",
    entityId: id,
    summary: `Updated media metadata for ${item.title}`,
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_MEDIA);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) {
    return NextResponse.json({ error: "Media item not found." }, { status: 404 });
  }

  const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
  const fullPath = path.resolve(uploadDir, asset.storagePath);
  if (fullPath.startsWith(uploadDir + path.sep)) {
    await fs.unlink(fullPath).catch(() => {});
  }

  await prisma.mediaAsset.delete({ where: { id } });
  await logActivity({
    userId: user.id,
    action: "media_deleted",
    entityType: "media",
    entityId: id,
    summary: `Deleted media ${asset.originalName}`,
  });

  return NextResponse.json({ ok: true });
}
