import nodemailer from "nodemailer";
import { getBranding, getSiteSettings } from "./data";
import { getEnquiryCategoryLabel } from "./constants";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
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

export async function sendMailSafe(opts: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
}): Promise<{ delivered: boolean; mode: "smtp" | "console_log" }> {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || "no-reply@example.com";
  if (!transporter) {
    console.info("[MAIL DEV LOG]", {
      to: opts.to,
      subject: opts.subject,
      preview: opts.text.slice(0, 240),
    });
    return { delivered: false, mode: "console_log" };
  }

  try {
    await transporter.sendMail({
      from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    return { delivered: true, mode: "smtp" };
  } catch (err) {
    console.error("[MAIL ERROR]", err instanceof Error ? err.message : "Unknown SMTP error");
    return { delivered: false, mode: "smtp" };
  }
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

  const routingMap = settings.emailRouting ?? {};
  const teamRecipient =
    routingMap[enquiry.category] ||
    routingMap.default ||
    settings.contact.email ||
    "";

  const detailRows = Object.entries(enquiry.payload)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;">${escapeEmailHtml(k)}</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeEmailHtml(String(v))}</td></tr>`
    )
    .join("");

  if (teamRecipient && !teamRecipient.includes("[placeholder]")) {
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
        </div>
      </div>
    `;
    await sendMailSafe({
      to: teamRecipient,
      subject: `[${brandName}] New ${categoryLabel} (${enquiry.referenceCode})`,
      html: internalHtml,
      text: `New enquiry ${enquiry.referenceCode} (${categoryLabel}) from ${enquiry.fullName} <${enquiry.email}>.\n\n${enquiry.message ?? ""}`,
    });
  }

  // Send visitor acknowledgement email (always dynamically branded!)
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
          ${escapeEmailHtml(branding.legalCompanyName)}<br/>
          This is an automated acknowledgement email. Please keep your reference code for future communication.
        </p>
      </div>
    </div>
  `;
  await sendMailSafe({
    to: enquiry.email,
    subject: `Thank you for contacting ${brandName} [${enquiry.referenceCode}]`,
    html: ackHtml,
    text: `Dear ${enquiry.fullName},\n\nThank you for contacting ${brandName}. We received your ${categoryLabel} enquiry with reference ${enquiry.referenceCode}.\n\n${branding.legalCompanyName}`,
  });
}

export async function sendPasswordResetEmail(email: string, name: string, resetUrl: string) {
  const branding = await getBranding();
  const brandName = branding.publicBrandName;
  await sendMailSafe({
    to: email,
    subject: `[${brandName}] Password Reset Request`,
    html: `<p>Hello ${escapeEmailHtml(name)},</p><p>A password reset was requested for your ${escapeEmailHtml(brandName)} admin account.</p><p><a href="${escapeEmailHtml(resetUrl)}">Reset your password</a> (expires in 1 hour).</p><p>If you did not request this, you can safely ignore this message.</p>`,
    text: `Hello ${name}, reset your ${brandName} password here (expires in 1 hour): ${resetUrl}`,
  });
}
