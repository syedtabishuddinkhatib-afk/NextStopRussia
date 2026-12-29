import { NextResponse } from "next/server";
import { clearSessionCookie, destroyCurrentSession, getCurrentUser, logActivity } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  await destroyCurrentSession();
  if (user) {
    await logActivity({
      userId: user.id,
      action: "logout",
      entityType: "auth",
      entityId: user.id,
      summary: `${user.email} signed out`,
    });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
