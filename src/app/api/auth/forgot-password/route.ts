import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, generateSecureToken, getClientIp, sha256, verifySameOrigin } from "@/lib/security";
import { sendPasswordResetEmail } from "@/lib/email";

const schema = z.object({ email: z.string().email().max(200) });

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const limit = checkRateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reset requests. Try again later." }, { status: 429 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive) {
    const rawToken = generateSecureToken(24);
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetTokenHash: sha256(rawToken),
        resetTokenExpiresAt: expires,
      },
    });
    const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    await sendPasswordResetEmail(user.email, user.name, `${appUrl}/admin/reset-password?token=${rawToken}`);
  }

  // Always return generic success message to prevent email enumeration
  return NextResponse.json({
    ok: true,
    message: "If an active account matches that email, a password reset link has been sent.",
  });
}
