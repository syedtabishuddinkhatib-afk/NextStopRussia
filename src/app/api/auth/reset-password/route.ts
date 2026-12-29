import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, sha256, validatePasswordStrength, verifySameOrigin } from "@/lib/security";
import { logActivity } from "@/lib/auth";

const schema = z.object({
  token: z.string().min(20).max(200),
  newPassword: z.string().min(10).max(200),
});

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reset token or password." }, { status: 400 });
  }
  const strengthErr = validatePasswordStrength(parsed.data.newPassword);
  if (strengthErr) {
    return NextResponse.json({ error: strengthErr }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash: sha256(parsed.data.token),
      resetTokenExpiresAt: { gt: new Date() },
      isActive: true,
    },
  });
  if (!user) {
    return NextResponse.json({ error: "Reset link is invalid or has expired." }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(parsed.data.newPassword),
        mustChangePassword: false,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  await logActivity({
    userId: user.id,
    action: "password_reset",
    entityType: "user",
    entityId: user.id,
    summary: `${user.email} reset password via token`,
  });

  return NextResponse.json({ ok: true });
}
