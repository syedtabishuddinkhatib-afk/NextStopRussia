import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, createSession, logActivity } from "@/lib/auth";
import { checkRateLimit, getClientIp, verifyPassword, verifySameOrigin } from "@/lib/security";

const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const maxAttempts = Number(process.env.RATE_LIMIT_LOGIN_MAX || 10);
  const limit = checkRateLimit(`login:${ip}`, maxAttempts, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Please try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide a valid email and password." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const emailLimit = checkRateLimit(`login:email:${email}`, Math.max(maxAttempts, 15), 15 * 60 * 1000);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts for this account. Please try again in ${emailLimit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }
  const user = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

  if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    await logActivity({
      action: "login_failed",
      entityType: "auth",
      summary: `Failed login attempt for ${email}`,
      ipAddress: ip,
    });
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const { token, expiresAt } = await createSession(user.id, req);
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await logActivity({
    userId: user.id,
    action: "login_success",
    entityType: "auth",
    entityId: user.id,
    summary: `${user.email} signed in`,
    ipAddress: ip,
  });

  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      roleName: user.role.name,
      roleSlug: user.role.slug,
      mustChangePassword: user.mustChangePassword,
    },
  });
  attachSessionCookie(res, token, expiresAt);
  return res;
}
