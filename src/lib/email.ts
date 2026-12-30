import nodemailer from "nodemailer";
import { getBranding, getSiteSettings } from "./data";
import { getEnquiryCategoryLabel } from "./constants";

export type EmailMode = "smtp" | "test" | "log";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

export function getEmailMode(): EmailMode {
  const configured = (process.env.EMAIL_MODE || "").toLowerCase().trim();
  if (configured === "log") return "log";
  if (configured === "test") return isSmtpConfigured() ? "test" : "log";
  return isSmtpConfigured() ? "smtp" : "log";
}

export function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
}

function escapeEmailHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function maskEmailForLog(addr: string): string {
  const at = addr.indexOf("@");
  if (at <= 0) return "[redacted]";
  return `***@${addr.slice(at + 1)}`;
}

function isValidEmail(val: string): boolean {
  return (
    !/[\r\n,;<>]/.test(val) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) &&
    !val.includes("[placeholder]")
  );
}

function normalizeSafeEmail(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!isValidEmail(trimmed)) return undefined;
  return trimmed.toLowerCase();
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendMailSafe(opts: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  meta?: { kind: string; referenceCode?: string; category?: string };
}): Promise<{ delivered: boolean; mode: EmailMode }> {
  const mode = getEmailMode();
  const from = process.env.SMTP_FROM || "no-reply@example.com";
  const safeReplyTo = normalizeSafeEmail(opts.replyTo);
  const rawList = Array.isArray(opts.to) ? opts.to : [opts.to];
  const validTargets = rawList.map((e) => e.trim()).filter(isValidEmail);
  const maskedTargets = validTargets.map(maskEmailForLog);

  if (validTargets.length === 0) {
    return { delivered: false, mode };
  }

  // Log-only mode: NEVER log customer email addresses or message contents
  if (mode === "log") {
    console.info("[MAIL LOG-ONLY]", {
      mode,
      kind: opts.meta?.kind ?? "generic",
      referenceCode: opts.meta?.referenceCode ?? null,
      category: opts.meta?.category ?? null,
      recipientDomains: maskedTargets,
    });
    return { delivered: false, mode: "log" };
  }

  const testRecipient = (process.env.EMAIL_TEST_RECIPIENT || "").trim();
  const finalTo = mode === "test" ? (isValidEmail(testRecipient) ? [testRecipient] : []) : validTargets;
  if (mode === "test" && finalTo.length === 0) {
    console.info("[MAIL TEST-SKIPPED]", {
      reason: "EMAIL_TEST_RECIPIENT not configured",
      kind: opts.meta?.kind ?? "generic",
      referenceCode: opts.meta?.referenceCode ?? null,
    });
    return { delivered: false, mode: "test" };
  }

  const finalSubject = mode === "test" ? `[TEST] ${opts.subject}` : opts.subject;
  const finalHtml =
    mode === "test"
      ? `<div style="background:#fef3c7;color:#92400e;padding:8px 14px;font-family:Arial,sans-serif;font-size:12px;border:1px solid #f59e0b;margin-bottom:12px;"><strong>EMAIL_MODE=test:</strong> Diverted from intended recipient(s) (${escapeEmailHtml(maskedTargets.join(", "))}). Real customers were NOT emailed.</div>${opts.html}`
      : opts.html;
  const finalText =
    mode === "test"
      ? `[EMAIL_MODE=test — diverted from ${maskedTargets.join(", ")}]\n\n${opts.text}`
      : opts.text;

  const transporter = getTransporter();
  if (!transporter) {
    return { delivered: false, mode: "log" };
  }

  // Deliver with 1 transient retry (500ms backoff) on network error
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await transporter.sendMail({
        from,
        to: finalTo,
        ...(safeReplyTo ? { replyTo: safeReplyTo } : {}),
        subject: finalSubject,
        html: finalHtml,
        text: finalText,
      });
      console.info("[MAIL SENT]", {
        mode,
        kind: opts.meta?.kind ?? "generic",
        referenceCode: opts.meta?.referenceCode ?? null,
        attempt,
        recipients: finalTo.length,
      });
      return { delivered: true, mode };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown SMTP error";
      if (attempt === 1) {
        await sleep(500);
        continue;
      }
      console.error("[MAIL ERROR]", {
        mode,
        kind: opts.meta?.kind ?? "generic",
        referenceCode: opts.meta?.referenceCode ?? null,
        error: msg.slice(0, 180),
      });
      return { delivered: false, mode };
    }
  }

  return { delivered: false, mode };
}

export async function sendEnquiryNotifications(enquiry: {
  referenceCode: string;
  category: string;
  fullName: string;
  companyName?: string | null;
  email: string;
  phone?: string | null;
  country?: string | null;
  message?: string | null;
  payload: Record<string, unknown>;
}) {
  const [branding, settings] = await Promise.all([getBranding(), getSiteSettings()]);
  const brandName = branding.publicBrandName;
  const primaryColor = branding.primaryColor;
  const categoryLabel = getEnquiryCategoryLabel(enquiry.category);
  const siteBase = (settings.seo.canonicalDomain || process.env.APP_URL || "").replace(/\/+$/, "");

  const routingMap = settings.emailRouting ?? {};
  const businessRecipient = (routingMap[enquiry.category] || "").trim();
  const rawDefaultRecipient = (routingMap.default || "").trim();
  const rawContactRecipient = (settings.contact.email || "").trim();
  const defaultRecipient = isValidEmail(rawDefaultRecipient)
    ? rawDefaultRecipient
    : isValidEmail(rawContactRecipient)
    ? rawContactRecipient
    : "";
  const centralRecipient = (routingMap.central || "").trim();
  const customerReplyTo = normalizeSafeEmail(enquiry.email);

  // Deduplicated internal recipients: business-specific (or default fallback) + central admin
  const internalSet = new Set<string>();
  const primaryTeam = isValidEmail(businessRecipient) ? businessRecipient : defaultRecipient;
  if (isValidEmail(primaryTeam)) internalSet.add(primaryTeam.toLowerCase());
  if (isValidEmail(centralRecipient)) internalSet.add(centralRecipient.toLowerCase());
  const internalRecipients = [...internalSet];

  const detailRows = Object.entries(enquiry.payload)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;">${escapeEmailHtml(k)}</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeEmailHtml(String(v))}</td></tr>`
    )
    .join("");

  if (internalRecipients.length > 0) {
    const adminLink = siteBase ? `<p style="margin-top:16px;font-size:12px;"><a href="${escapeEmailHtml(siteBase)}/admin/enquiries">Open Enquiry Dashboard</a></p>` : "";
    const internalHtml = `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#0f172a;">
        <div style="background:${escapeEmailHtml(primaryColor)};color:#fff;padding:18px 24px;border-radius:8px 8px 0 0;">
          <h2 style="margin:0;font-size:18px;">${escapeEmailHtml(brandName)} — New Enquiry</h2>
          <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">Reference: ${escapeEmailHtml(enquiry.referenceCode)} | ${escapeEmailHtml(categoryLabel)}</p>
        </div>
        <div style="border:1px solid #e2e8f0;border-top:none;padding:20px 24px;border-radius:0 0 8px 8px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">Name</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;">${escapeEmailHtml(enquiry.fullName)}</td></tr>
            ${enquiry.companyName ? `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">Company</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;">${escapeEmailHtml(enquiry.companyName)}</td></tr>` : ""}
            <tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">Email</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;">${escapeEmailHtml(enquiry.email)}</td></tr>
            ${enquiry.phone ? `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">Phone</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;">${escapeEmailHtml(enquiry.phone)}</td></tr>` : ""}
            ${enquiry.country ? `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">Country</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;">${escapeEmailHtml(enquiry.country)}</td></tr>` : ""}
            ${detailRows}
          </table>
          ${enquiry.message ? `<div style="margin-top:16px;padding:12px;background:#f8fafc;border-radius:6px;"><strong>Message:</strong><p style="margin:6px 0 0;white-space:pre-line;">${escapeEmailHtml(enquiry.message)}</p></div>` : ""}
          ${adminLink}
        </div>
      </div>
    `;
    await sendMailSafe({
      to: internalRecipients,
      subject: `[${brandName}] New ${categoryLabel} (${enquiry.referenceCode})`,
      html: internalHtml,
      text: `New enquiry ${enquiry.referenceCode} (${categoryLabel}) received. View in Admin Panel${siteBase ? `: ${siteBase}/admin/enquiries` : ""}.`,
      replyTo: customerReplyTo,
      meta: { kind: "internal_notification", referenceCode: enquiry.referenceCode, category: enquiry.category },
    });
  }

  // Send visitor acknowledgement email (always dynamically branded!)
  const websiteLine = siteBase
    ? `<br/><a href="${escapeEmailHtml(siteBase)}" style="color:${escapeEmailHtml(primaryColor)};">${escapeEmailHtml(siteBase)}</a>`
    : "";
  const ackHtml = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;">
      <div style="background:${escapeEmailHtml(primaryColor)};color:#fff;padding:18px 24px;border-radius:8px 8px 0 0;">
        <h2 style="margin:0;font-size:18px;">${escapeEmailHtml(brandName)}</h2>
      </div>
      <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 8px 8px;">
        <p style="margin-top:0;">Dear ${escapeEmailHtml(enquiry.fullName)},</p>
        <p>Thank you for contacting <strong>${escapeEmailHtml(brandName)}</strong>. We have received your enquiry regarding <strong>${escapeEmailHtml(categoryLabel)}</strong>.</p>
        <p style="padding:10px 14px;background:#f1f5f9;border-radius:6px;display:inline-block;"><strong>Reference Code:</strong> ${escapeEmailHtml(enquiry.referenceCode)}</p>
        <p>Our relevant team will review your submission and respond using the contact details you provided.</p>
        <p style="font-size:12px;color:#64748b;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px;">
          ${escapeEmailHtml(branding.legalCompanyName)}${websiteLine}<br/>
          This is an automated acknowledgement email. Please keep your reference code for future communication.
        </p>
      </div>
    </div>
  `;
  await sendMailSafe({
    to: enquiry.email,
    subject: `Thank you for contacting ${brandName} [${enquiry.referenceCode}]`,
    html: ackHtml,
    text: `Dear ${enquiry.fullName},\n\nThank you for contacting ${brandName}. We received your ${categoryLabel} enquiry with reference ${enquiry.referenceCode}.\n\n${branding.legalCompanyName}${siteBase ? `\n${siteBase}` : ""}`,
    meta: { kind: "customer_ack", referenceCode: enquiry.referenceCode, category: enquiry.category },
  });
}

export async function sendPasswordResetEmail(email: string, name: string, resetUrl: string) {
  const branding = await getBranding();
  const brandName = branding.publicBrandName;
  await sendMailSafe({
    to: email,
    subject: `[${brandName}] Password Reset Request`,
    html: `<p>Hello ${escapeEmailHtml(name)},</p><p>A password reset was requested for your ${escapeEmailHtml(brandName)} admin account.</p><p><a href="${escapeEmailHtml(resetUrl)}">Reset your password</a> (expires in 1 hour).</p><p>If you did not request this, you can safely ignore this message.</p>`,
    text: `Hello ${name}, reset your ${brandName} password here (expires in 1 hour).`,
    meta: { kind: "password_reset" },
  });
}
