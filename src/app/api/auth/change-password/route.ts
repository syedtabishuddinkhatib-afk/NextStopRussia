import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, createSession, logActivity, requireApiAuth } from "@/lib/auth";
import { hashPassword, validatePasswordStrength, verifyPassword } from "@/lib/security";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(10).max(200),
});

export async function POST(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, undefined, true);
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete both password fields." }, { status: 400 });
  }

  const strengthErr = validatePasswordStrength(parsed.data.newPassword);
  if (strengthErr) {
    return NextResponse.json({ error: strengthErr }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || !verifyPassword(parsed.data.currentPassword, dbUser.passwordHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return NextResponse.json({ error: "New password must be different from your current password." }, { status: 400 });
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
    // Revoke all existing sessions (forces other devices to re-authenticate)
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  const { token, expiresAt } = await createSession(user.id, req);

  await logActivity({
    userId: user.id,
    action: "password_changed",
    entityType: "user",
    entityId: user.id,
    summary: `${user.email} updated their password (existing sessions revoked)`,
  });

  const res = NextResponse.json({ ok: true });
  attachSessionCookie(res, token, expiresAt);
  return res;
}
