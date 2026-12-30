/**
 * Secure Gmail SMTP Smoke Test — reuses the real NextStopRussia email module
 * (`src/lib/email.ts`) without duplicating transporter configuration.
 *
 * Modes:
 *   --self-test           Non-secret offline validation (zero network, zero secrets).
 *   SEND_TEST_EMAIL=false Mode A (default): verifies Gmail SMTP auth via `verify()` ONLY.
 *                         `sendMail` is hard-blocked and NEVER called.
 *   SEND_TEST_EMAIL=true  Mode B: verifies auth, then sends EXACTLY ONE synthetic test email
 *                         via `sendMailSafe()` strictly diverted to EMAIL_TEST_RECIPIENT.
 *
 * Security: NEVER prints secrets, credentials, email addresses, or raw error objects.
 */
import nodemailer from "nodemailer";
import { getEmailMode, getTransporter, isSmtpConfigured, sendMailSafe } from "../../src/lib/email";

const SINGLE_EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

function extractAddr(raw: string): string {
  const m = raw.match(/<([^<>]+)>/);
  return (m ? m[1] : raw).trim().toLowerCase();
}

function scrub(text: string): string {
  let out = text;
  for (const key of ["SMTP_USER", "SMTP_PASS", "SMTP_FROM", "EMAIL_TEST_RECIPIENT"]) {
    const val = process.env[key];
    if (val && val.length >= 3) {
      out = out.split(val).join("[REDACTED]");
    }
    if (key === "SMTP_FROM" && val) {
      const addr = extractAddr(val);
      if (addr && addr.length >= 3) out = out.split(addr).join("[REDACTED]");
    }
  }
  return out.slice(0, 240);
}

function isPlaceholder(val: string): boolean {
  return /REPLACE_WITH|YOUR_16_CHAR|\[placeholder\]/i.test(val);
}

function validateConfig(): { recipient: string } {
  if ((process.env.EMAIL_MODE || "").trim().toLowerCase() !== "test") {
    throw new Error("EMAIL_MODE must be set to 'test'. Aborting.");
  }
  if (process.env.SMTP_HOST !== "smtp.gmail.com") {
    throw new Error("SMTP_HOST must be 'smtp.gmail.com'. Aborting.");
  }
  if (process.env.SMTP_PORT !== "587") {
    throw new Error("SMTP_PORT must be '587' (STARTTLS). Aborting.");
  }
  if (process.env.SMTP_SECURE !== "false") {
    throw new Error("SMTP_SECURE must be 'false' for port 587 STARTTLS. Aborting.");
  }

  for (const key of ["SMTP_USER", "SMTP_PASS", "SMTP_FROM", "EMAIL_TEST_RECIPIENT"] as const) {
    const val = (process.env[key] || "").trim();
    if (!val || isPlaceholder(val)) {
      throw new Error(`Required secret ${key} is missing or still a placeholder. Aborting.`);
    }
    if (/[\r\n]/.test(val)) {
      throw new Error(`Secret ${key} contains invalid newline characters. Aborting.`);
    }
  }

  const recipient = (process.env.EMAIL_TEST_RECIPIENT || "").trim();
  if (!SINGLE_EMAIL_RE.test(recipient)) {
    throw new Error("EMAIL_TEST_RECIPIENT is not a valid single email address. Aborting.");
  }

  const smtpUser = (process.env.SMTP_USER || "").trim().toLowerCase();
  if (!SINGLE_EMAIL_RE.test(smtpUser)) {
    throw new Error("SMTP_USER must be a valid full Gmail address. Aborting.");
  }

  const fromAddr = extractAddr(process.env.SMTP_FROM || "");
  if (!SINGLE_EMAIL_RE.test(fromAddr)) {
    throw new Error("SMTP_FROM must contain a valid sender email address. Aborting.");
  }
  if (fromAddr !== smtpUser) {
    console.warn("WARN: SMTP_FROM email differs from SMTP_USER. Ensure it is verified in Gmail 'Send mail as'.");
  }

  if (!isSmtpConfigured() || getEmailMode() !== "test") {
    throw new Error("src/lib/email.ts did not resolve to EMAIL_MODE=test with SMTP configured. Aborting.");
  }

  return { recipient };
}

async function runSelfTest() {
  console.log("=== Running offline non-secret SMTP safety self-test ===");
  const prevEnv = { ...process.env };
  const origCreate = nodemailer.createTransport;
  let capturedSends = 0;
  let lastMail: Record<string, unknown> | null = null;
  let verifyCalls = 0;

  try {
    process.env.EMAIL_MODE = "test";
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_SECURE = "false";
    process.env.SMTP_USER = "selftest-sender@example.invalid";
    process.env.SMTP_PASS = "selftest-not-a-real-pass";
    process.env.SMTP_FROM = "NextStopRussia <selftest-sender@example.invalid>";
    process.env.EMAIL_TEST_RECIPIENT = "selftest-inbox@example.invalid";

    // Stub nodemailer transport completely offline
    (nodemailer as unknown as { createTransport: typeof nodemailer.createTransport }).createTransport = (() => ({
      verify: async () => {
        verifyCalls += 1;
        return true;
      },
      sendMail: async (msg: Record<string, unknown>) => {
        capturedSends += 1;
        lastMail = msg;
        return { messageId: "offline-self-test-id" };
      },
      close: () => {},
    })) as unknown as typeof nodemailer.createTransport;

    // 1. Verify config validation passes
    const { recipient } = validateConfig();
    if (recipient !== "selftest-inbox@example.invalid") {
      throw new Error("Self-test: unexpected recipient validation result.");
    }

    // 2. Verify Mode A (auth-only) hard-blocks sendMail and never sends
    const t = getTransporter();
    if (!t) throw new Error("Self-test: getTransporter() returned null.");
    (t as unknown as { sendMail: () => never }).sendMail = () => {
      throw new Error("FORBIDDEN: sendMail invoked during auth-only mode");
    };
    await t.verify();
    if (verifyCalls !== 1 || capturedSends !== 0) {
      throw new Error("Self-test: auth-only mode did not verify cleanly with 0 sends.");
    }
    console.log("PASS [1/4]: Auth-only mode verified transport with 0 emails sent.");

    // 3. Verify missing EMAIL_TEST_RECIPIENT aborts safely (0 sends)
    process.env.EMAIL_TEST_RECIPIENT = "";
    const skipped = await sendMailSafe({
      to: ["synthetic-customer@example.invalid"],
      subject: "[NextStopRussia] Gmail SMTP Smoke Test",
      html: "<p>test</p>",
      text: "test",
      meta: { kind: "self_test" },
    });
    if (skipped.delivered || capturedSends !== 0) {
      throw new Error("Self-test: missing EMAIL_TEST_RECIPIENT did not skip sending.");
    }
    console.log("PASS [2/4]: Missing EMAIL_TEST_RECIPIENT safely aborted (0 sends).");

    // 4. Verify invalid recipient fails validateConfig()
    process.env.EMAIL_TEST_RECIPIENT = "a@b.com,c@d.com";
    let rejected = false;
    try {
      validateConfig();
    } catch {
      rejected = true;
    }
    if (!rejected) {
      throw new Error("Self-test: multi-recipient injection was not rejected.");
    }
    console.log("PASS [3/4]: Invalid/multi-recipient test inbox rejected.");

    // 5. Verify Mode B diverts strictly to EMAIL_TEST_RECIPIENT, no CC/BCC, exactly 1 send
    process.env.EMAIL_TEST_RECIPIENT = "selftest-inbox@example.invalid";
    const sent = await sendMailSafe({
      to: ["synthetic-diversion-check@invalid.example"],
      subject: "[NextStopRussia] Gmail SMTP Smoke Test",
      html: "<p>Synthetic smoke test</p>",
      text: "Synthetic smoke test",
      meta: { kind: "smtp_smoke_test" },
    });
    if (!sent.delivered || sent.mode !== "test" || capturedSends !== 1 || !lastMail) {
      throw new Error("Self-test: Mode B send behavior mismatch.");
    }
    const mailObj = lastMail as Record<string, unknown>;
    const toList = mailObj.to as string[];
    if (!Array.isArray(toList) || toList.length !== 1 || toList[0] !== "selftest-inbox@example.invalid") {
      throw new Error("Self-test: Mode B did not divert strictly to EMAIL_TEST_RECIPIENT.");
    }
    if (mailObj.cc !== undefined || mailObj.bcc !== undefined) {
      throw new Error("Self-test: CC or BCC must never be set in smoke test.");
    }
    if (!String(mailObj.subject || "").includes("[TEST]") || !String(mailObj.subject || "").includes("[NextStopRussia] Gmail SMTP Smoke Test")) {
      throw new Error("Self-test: Mode B subject missing [TEST] prefix or smoke test title.");
    }
    console.log("PASS [4/4]: Mode B diverted strictly to test inbox, 0 CC/BCC, exactly 1 send.");
    console.log("SELF-TEST RESULT: PASS");
  } finally {
    (nodemailer as unknown as { createTransport: typeof nodemailer.createTransport }).createTransport = origCreate;
    process.env = prevEnv;
  }
}

async function runLiveSmokeTest() {
  const sendTestEmail = (process.env.SEND_TEST_EMAIL || "false").trim().toLowerCase() === "true";
  const { recipient } = validateConfig();

  console.log(`Mode: ${sendTestEmail ? "B (auth verify + ONE synthetic test email)" : "A (auth-only verify, 0 emails sent)"}`);
  console.log(`Configured email mode: ${getEmailMode()} | Host: smtp.gmail.com:587 (STARTTLS)`);

  // Step 1: Verify SMTP connection & Gmail authentication via real email.ts transporter
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error("getTransporter() returned null.");
  }

  // Hard-block sendMail during verification (and permanently for Mode A!)
  (transporter as unknown as { sendMail: () => never }).sendMail = () => {
    throw new Error("FORBIDDEN: sendMail cannot be invoked during authentication-only verification.");
  };

  try {
    await transporter.verify();
  } finally {
    if (typeof transporter.close === "function") transporter.close();
  }
  console.log("PASS: Gmail SMTP connection and authentication verified.");

  if (!sendTestEmail) {
    console.log("RESULT: PASS (auth-only mode — zero emails sent).");
    return;
  }

  // Step 2 (Mode B ONLY): Wrap nodemailer.createTransport to enforce at-most-1 send,
  // zero CC/BCC, and strict single-recipient equality with EMAIL_TEST_RECIPIENT.
  const origCreate = nodemailer.createTransport;
  let sendCount = 0;

  try {
    (nodemailer as unknown as { createTransport: typeof nodemailer.createTransport }).createTransport = ((
      ...args: Parameters<typeof nodemailer.createTransport>
    ) => {
      const realTransport = origCreate(...args);
      const realSendMail = realTransport.sendMail.bind(realTransport);
      realTransport.sendMail = async (msg: Parameters<typeof realTransport.sendMail>[0]) => {
        if (sendCount >= 1) {
          throw new Error("FORBIDDEN: Attempted to send more than 1 smoke-test email.");
        }
        const m = msg as unknown as Record<string, unknown>;
        if (m.cc !== undefined || m.bcc !== undefined) {
          throw new Error("FORBIDDEN: CC/BCC fields are not allowed in smoke test.");
        }
        const to = Array.isArray(m.to) ? m.to : [m.to];
        if (to.length !== 1 || String(to[0] || "").trim().toLowerCase() !== recipient.toLowerCase()) {
          throw new Error("FORBIDDEN: Recipient does not strictly match EMAIL_TEST_RECIPIENT.");
        }
        sendCount += 1;
        return realSendMail(msg);
      };
      return realTransport;
    }) as unknown as typeof nodemailer.createTransport;

    const timestamp = new Date().toISOString();
    const res = await sendMailSafe({
      // Synthetic non-routable address verifies EMAIL_MODE=test diversion directly
      to: ["synthetic-diversion-check@invalid.example"],
      subject: "[NextStopRussia] Gmail SMTP Smoke Test",
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;padding:16px;border:1px solid #e2e8f0;border-radius:8px;">
        <h2 style="margin-top:0;color:#0F2744;">NextStopRussia — Gmail SMTP Smoke Test</h2>
        <p>This is a single synthetic verification email sent manually via GitHub Actions with <code>EMAIL_MODE=test</code>.</p>
        <p>No real customer data is included, and no customer or business contact was emailed.</p>
        <p style="font-size:12px;color:#64748b;">Timestamp (UTC): ${timestamp}</p>
      </div>`,
      text: `NextStopRussia — Gmail SMTP Smoke Test\n\nSingle synthetic verification email sent manually via GitHub Actions (EMAIL_MODE=test).\nNo real customer data included.\nTimestamp (UTC): ${timestamp}`,
      meta: { kind: "smtp_smoke_test", referenceCode: "SMOKE-TEST" },
    });

    if (!res.delivered || res.mode !== "test" || sendCount !== 1) {
      throw new Error(`Smoke test email did not complete cleanly (delivered=${res.delivered}, mode=${res.mode}, sendCount=${sendCount}).`);
    }
    console.log("PASS: Exactly ONE synthetic test email sent exclusively to EMAIL_TEST_RECIPIENT.");
    console.log("RESULT: PASS (Mode B complete).");
  } finally {
    (nodemailer as unknown as { createTransport: typeof nodemailer.createTransport }).createTransport = origCreate;
  }
}

const isSelfTest = process.argv.includes("--self-test");
(isSelfTest ? runSelfTest() : runLiveSmokeTest()).catch((err: unknown) => {
  const e = err as { code?: string; responseCode?: number; command?: string; message?: string };
  console.error("RESULT: FAIL");
  if (e?.code) console.error("  code:", e.code);
  if (e?.responseCode) console.error("  responseCode:", e.responseCode);
  if (e?.command) console.error("  command:", e.command);
  console.error("  detail:", scrub(e?.message || "Unknown SMTP error"));
  process.exit(1);
});
