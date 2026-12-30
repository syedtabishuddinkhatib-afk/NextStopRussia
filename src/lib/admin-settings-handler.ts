import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity, requireApiAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/data";
import { getEmailMode, isSmtpConfigured } from "@/lib/email";
import { validateSettingsEmailFields } from "@/lib/email-validation";
import { revalidatePublicSite } from "@/lib/revalidate";

const ALLOWED_KEYS = new Set(["contact", "social", "footer", "seo", "emailRouting", "privacy"]);

export interface SettingsRouteDeps {
  requireApiAuthFn?: typeof requireApiAuth;
  upsertSettingFn?: (args: {
    where: { key: string };
    update: { valueJson: string };
    create: { key: string; group: string; valueJson: string };
  }) => Promise<unknown>;
  logActivityFn?: typeof logActivity;
  revalidateFn?: typeof revalidatePublicSite;
  getSiteSettingsFn?: typeof getSiteSettings;
}

export async function handleSettingsGet(req: Request, deps: SettingsRouteDeps = {}) {
  const authFn = deps.requireApiAuthFn ?? requireApiAuth;
  const loadSettings = deps.getSiteSettingsFn ?? getSiteSettings;

  const { errorResponse } = await authFn(req, PERMISSIONS.MANAGE_SETTINGS);
  if (errorResponse) return errorResponse;

  const settings = await loadSettings();
  return NextResponse.json({
    settings,
    smtpConfigured: isSmtpConfigured(),
    emailMode: getEmailMode(),
    testRecipientConfigured: Boolean(process.env.EMAIL_TEST_RECIPIENT),
  });
}

export async function handleSettingsPut(req: Request, deps: SettingsRouteDeps = {}) {
  const authFn = deps.requireApiAuthFn ?? requireApiAuth;
  const upsertFn = deps.upsertSettingFn ?? ((args) => prisma.siteSetting.upsert(args));
  const auditFn = deps.logActivityFn ?? logActivity;
  const revalidateFn = deps.revalidateFn ?? revalidatePublicSite;
  const loadSettings = deps.getSiteSettingsFn ?? getSiteSettings;

  const { user, errorResponse } = await authFn(req, PERMISSIONS.MANAGE_SETTINGS);
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
  }

  // Unified strict email validation for all emailRouting fields and contact emails
  const emailCheck = validateSettingsEmailFields(body as Record<string, unknown>);
  if (!emailCheck.ok) {
    return NextResponse.json(
      { error: emailCheck.error, field: emailCheck.field },
      { status: 400 }
    );
  }

  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (!ALLOWED_KEYS.has(key) || typeof value !== "object" || value === null) continue;
    await upsertFn({
      where: { key },
      update: { valueJson: JSON.stringify(value) },
      create: { key, group: key, valueJson: JSON.stringify(value) },
    });
  }

  await auditFn({
    userId: user.id,
    action: "settings_updated",
    entityType: "settings",
    summary: `Updated site settings (${Object.keys(body).filter((k) => ALLOWED_KEYS.has(k)).join(", ")})`,
  });

  revalidateFn();
  const settings = await loadSettings();
  return NextResponse.json({ settings });
}
