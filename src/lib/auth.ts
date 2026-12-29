import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { generateSecureToken, safeJsonParse, sha256, verifySameOrigin } from "./security";
import { hasPermission, Permission } from "./permissions";

export const SESSION_COOKIE_NAME = "cms_session";
const SESSION_TTL_DAYS = 7;

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roleId: string;
  roleSlug: string;
  roleName: string;
  permissions: string[];
  mustChangePassword: boolean;
  isActive: boolean;
}

export async function createSession(userId: string, req?: Request): Promise<{
  token: string;
  expiresAt: Date;
}> {
  const token = generateSecureToken(32);
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      userAgent: req?.headers.get("user-agent")?.slice(0, 250) ?? null,
      ipAddress: req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    },
  });

  return { token, expiresAt };
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return;
  await prisma.session.deleteMany({
    where: { tokenHash: sha256(rawToken) },
  });
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const session = await prisma.session.findUnique({
      where: { tokenHash: sha256(rawToken) },
      include: {
        user: {
          include: { role: true },
        },
      },
    });

    if (!session) return null;
    if (session.expiresAt < new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }
    if (!session.user.isActive) return null;

    const permissions = safeJsonParse<string[]>(session.user.role.permissionsJson, []);
    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      roleId: session.user.roleId,
      roleSlug: session.user.role.slug,
      roleName: session.user.role.name,
      permissions,
      mustChangePassword: session.user.mustChangePassword,
      isActive: session.user.isActive,
    };
  } catch {
    return null;
  }
}

export async function requireApiAuth(
  req: Request,
  permission?: Permission,
  allowPasswordChangePending = false
): Promise<
  | { user: AuthenticatedUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  if (!verifySameOrigin(req)) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Invalid request origin." }, { status: 403 }),
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  if (user.mustChangePassword && !allowPasswordChangePending) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Password change required before continuing.", code: "MUST_CHANGE_PASSWORD" },
        { status: 403 }
      ),
    };
  }

  if (permission && !hasPermission(user.permissions, permission)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}

export async function logActivity(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary,
        metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch {
    // Audit logging must not crash user-facing mutations
  }
}
