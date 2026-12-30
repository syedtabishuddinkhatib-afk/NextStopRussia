import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { hashPassword, validatePasswordStrength } from "@/lib/security";

const createUserSchema = z.object({
  email: z.string().email().max(200),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(10).max(200),
  roleId: z.string().min(1),
  isActive: z.boolean().optional(),
});

export async function GET(req: Request) {
  const { errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_USERS);
  if (errorResponse) return errorResponse;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        mustChangePassword: true,
        lastLoginAt: true,
        createdAt: true,
        roleId: true,
        role: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);

  return NextResponse.json({ users, roles });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_USERS);
  if (errorResponse) return errorResponse;

  const parsed = createUserSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid user details." }, { status: 400 });
  }
  const strengthErr = validatePasswordStrength(parsed.data.password);
  if (strengthErr) return NextResponse.json({ error: strengthErr }, { status: 400 });

  const email = parsed.data.email.toLowerCase().trim();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });

  const created = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash: hashPassword(parsed.data.password),
      roleId: parsed.data.roleId,
      isActive: parsed.data.isActive !== false,
      mustChangePassword: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      roleId: true,
      role: { select: { id: true, name: true, slug: true } },
    },
  });

  await logActivity({
    userId: user.id,
    action: "user_created",
    entityType: "user",
    entityId: created.id,
    summary: `Created admin user ${created.email}`,
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const { user, errorResponse } = await requireApiAuth(req, PERMISSIONS.MANAGE_USERS);
  if (errorResponse) return errorResponse;

  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (b?.type === "role_permissions") {
    const roleId = String(b.roleId || "");
    if (!roleId) return NextResponse.json({ error: "roleId required." }, { status: 400 });
    const perms = Array.isArray(b.permissions) ? b.permissions.map(String) : [];
    const role = await prisma.role.update({
      where: { id: roleId },
      data: { permissionsJson: JSON.stringify(perms) },
    });
    await logActivity({
      userId: user.id,
      action: "role_updated",
      entityType: "role",
      entityId: roleId,
      summary: `Updated permissions for role "${role.name}"`,
    });
    return NextResponse.json({ role });
  }

  const id = String(b?.id || "");
  if (!id) return NextResponse.json({ error: "User id required." }, { status: 400 });

  if (id === user.id && b?.isActive === false) {
    return NextResponse.json({ error: "You cannot deactivate your own account." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(b?.name ? { name: String(b.name).trim().slice(0, 120) } : {}),
      ...(b?.roleId ? { roleId: String(b.roleId) } : {}),
      ...(b?.isActive !== undefined ? { isActive: Boolean(b.isActive) } : {}),
    },
    select: { id: true, email: true, name: true, isActive: true, roleId: true },
  });

  // Immediately revoke sessions on deactivation or role change
  if (b?.isActive === false || b?.roleId) {
    await prisma.session.deleteMany({ where: { userId: id } });
  }

  await logActivity({
    userId: user.id,
    action: "user_updated",
    entityType: "user",
    entityId: id,
    summary: `Updated user ${updated.email}`,
  });
  return NextResponse.json({ item: updated });
}
