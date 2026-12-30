/**
 * Complete Application Email Routing Validation (STRICT ZERO-OUTBOUND-EMAIL)
 *
 * Exercises the REAL `sendEnquiryNotifications()` and `sendMailSafe()` functions
 * from `src/lib/email.ts` across ALL 11 enquiry categories (all 6 business verticals
 * plus `partnership` and `general`).
 *
 * Safety guarantees:
 *  - Intercepts `nodemailer.createTransport` before any call is made.
 *  - Hard-blocks Node `net.Socket.prototype.connect` and `tls.connect` so any
 *    real network transmission attempt fails immediately.
 *  - Uses ONLY synthetic `.invalid` addresses (RFC 2606 non-routable).
 *  - Uses ZERO real SMTP credentials, ZERO production DB, ZERO real emails.
 *  - Outputs redacted route identifiers only (no real business/customer emails).
 */
import net from "net";
import tls from "tls";
import fs from "fs";
import nodemailer from "nodemailer";
import { prisma } from "../../src/lib/prisma";
import { ENQUIRY_CATEGORIES } from "../../src/lib/constants";
import { getEmailMode, sendEnquiryNotifications } from "../../src/lib/email";

// ── 1. Hard-block any outbound network connections ───────────────────────────
let networkAttempts = 0;
const origNetConnect = net.Socket.prototype.connect;
const origTlsConnect = tls.connect;

net.Socket.prototype.connect = function (..._args: unknown[]) {
  networkAttempts += 1;
  throw new Error("NETWORK_BLOCKED: Outbound TCP socket connection attempted during routing validation!");
} as typeof net.Socket.prototype.connect;

(tls as unknown as { connect: () => never }).connect = () => {
  networkAttempts += 1;
  throw new Error("NETWORK_BLOCKED: Outbound TLS connection attempted during routing validation!");
};

// ── 2. Captured mail structure & fake nodemailer transport ───────────────────
interface CapturedMail {
  from: string;
  to: string[];
  cc: unknown;
  bcc: unknown;
  replyTo: unknown;
  subject: string;
  html: string;
  text: string;
}

let capturedMails: CapturedMail[] = [];
let sendAttempts = 0;
let failTransport = false;

const origCreateTransport = nodemailer.createTransport;
(nodemailer as unknown as { createTransport: typeof nodemailer.createTransport }).createTransport = (() => ({
  verify: async () => true,
  sendMail: async (msg: Record<string, unknown>) => {
    sendAttempts += 1;
    if (failTransport) {
      throw new Error("Simulated ECONNECTION failure (synthetic)");
    }
    const rawTo = msg.to;
    const toList = Array.isArray(rawTo) ? rawTo.map(String) : rawTo ? [String(rawTo)] : [];
    capturedMails.push({
      from: String(msg.from || ""),
      to: toList,
      cc: msg.cc,
      bcc: msg.bcc,
      replyTo: msg.replyTo,
      subject: String(msg.subject || ""),
      html: String(msg.html || ""),
      text: String(msg.text || ""),
    });
    return { messageId: `captured-${capturedMails.length}` };
  },
  close: () => {},
})) as unknown as typeof nodemailer.createTransport;

// ── 3. In-memory Prisma stubs for getBranding() & getSiteSettings() ──────────
interface MockConfig {
  emailRouting: Record<string, string>;
  contactEmail?: string;
  canonicalDomain?: string;
}

let activeConfig: MockConfig = { emailRouting: {} };

const origBrandingFind = prisma.brandingSetting.findUnique.bind(prisma.brandingSetting);
const origSiteFindMany = prisma.siteSetting.findMany.bind(prisma.siteSetting);

(prisma.brandingSetting as unknown as { findUnique: () => Promise<unknown> }).findUnique = async () => ({
  id: "default",
  publicBrandName: "NextStopRussia TestBrand",
  legalCompanyName: "Test Legal Entity [Synthetic]",
  shortBrandName: "NSR",
  tagline: "Synthetic validation",
  companyDescription: "Synthetic",
  primaryLogoUrl: null,
  lightLogoUrl: null,
  darkLogoUrl: null,
  mobileLogoUrl: null,
  faviconUrl: null,
  defaultOgImageUrl: null,
  primaryColor: "#0F2744",
  secondaryColor: "#1E3A5F",
  accentColor: "#C2410C",
  headingFont: "Plus Jakarta Sans",
  bodyFont: "Inter",
  defaultSeoSiteName: "NextStopRussia TestBrand",
  translationsJson: "{}",
  draftJson: null,
  version: 1,
});

(prisma.siteSetting as unknown as { findMany: () => Promise<unknown[]> }).findMany = async () => [
  {
    key: "contact",
    group: "contact",
    valueJson: JSON.stringify({ email: activeConfig.contactEmail ?? "contact-fallback@route.invalid" }),
  },
  {
    key: "seo",
    group: "seo",
    valueJson: JSON.stringify({
      canonicalDomain: activeConfig.canonicalDomain ?? "https://synthetic.invalid",
      robotsIndex: true,
    }),
  },
  {
    key: "emailRouting",
    group: "email",
    valueJson: JSON.stringify(activeConfig.emailRouting),
  },
];

// ── 4. Synthetic route map (RFC 2606 .invalid — never routable) ──────────────
const ROUTE_EMAILS: Record<string, string> = {
  education: "route-education@synthetic.invalid",
  tourism: "route-tourism@synthetic.invalid",
  guide_assistance: "route-guide@synthetic.invalid",
  workforce_employer: "route-wf-employer@synthetic.invalid",
  workforce_worker: "route-wf-worker@synthetic.invalid",
  pharma_consultancy: "route-pharma-consult@synthetic.invalid",
  pharma_supply: "route-pharma-supply@synthetic.invalid",
  ayurvedic: "route-ayurvedic@synthetic.invalid",
  veterinary: "route-veterinary@synthetic.invalid",
  partnership: "route-partnership@synthetic.invalid",
  general: "route-general@synthetic.invalid",
};

const CENTRAL_EMAIL = "route-central@synthetic.invalid";
const DEFAULT_EMAIL = "route-default@synthetic.invalid";
const CONTACT_EMAIL = "route-contact@synthetic.invalid";
const CUSTOMER_EMAIL = "customer-inquiry@synthetic.invalid";
const TEST_INBOX = "captured-test-inbox@synthetic.invalid";

function setSmtpEnv(mode: "smtp" | "test" | "log", testRecipient = TEST_INBOX) {
  process.env.EMAIL_MODE = mode;
  process.env.SMTP_HOST = "captured.invalid";
  process.env.SMTP_PORT = "587";
  process.env.SMTP_SECURE = "false";
  process.env.SMTP_USER = "synthetic-sender@synthetic.invalid";
  process.env.SMTP_PASS = "not-a-real-secret";
  process.env.SMTP_FROM = "NextStopRussia <synthetic-sender@synthetic.invalid>";
  process.env.EMAIL_TEST_RECIPIENT = testRecipient;
}

function resetCapture() {
  capturedMails = [];
  sendAttempts = 0;
  failTransport = false;
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

function labelForAddr(addr: string): string {
  const lower = addr.toLowerCase();
  for (const [k, v] of Object.entries(ROUTE_EMAILS)) {
    if (lower === v.toLowerCase()) return `route:${k}`;
  }
  if (lower === CENTRAL_EMAIL) return "admin:central";
  if (lower === DEFAULT_EMAIL) return "fallback:default";
  if (lower === CONTACT_EMAIL) return "fallback:contact";
  if (lower === CUSTOMER_EMAIL) return "customer:ack";
  if (lower === TEST_INBOX) return "diverted:test-inbox";
  return `other:***@${lower.split("@")[1] || "redacted"}`;
}

function formatCaptured(list: string[]): string {
  return list.map(labelForAddr).sort().join(", ") || "(none)";
}

interface ReportRow {
  route: string;
  resolution: string;
  adminCopy: string;
  fallback: string;
  result: "PASS" | "FAIL";
}

interface Finding {
  severity: "INFO" | "LOW" | "MEDIUM";
  id: string;
  note: string;
}

async function main() {
  const rows: ReportRow[] = [];
  const findings: Finding[] = [];
  let scenariosPassed = 0;
  let scenariosFailed = 0;
  const testedRoutes = new Set<string>();

  async function runScenario(
    name: string,
    fn: () => Promise<ReportRow | void>
  ) {
    try {
      const row = await fn();
      scenariosPassed += 1;
      if (row) rows.push(row);
      console.log(`PASS: ${name}`);
    } catch (err) {
      scenariosFailed += 1;
      console.error(`FAIL: ${name} -> ${(err as Error).message}`);
      rows.push({
        route: name,
        resolution: (err as Error).message.slice(0, 60),
        adminCopy: "n/a",
        fallback: "n/a",
        result: "FAIL",
      });
    }
  }

  // Silence expected internal log noise during transport-failure/log-mode tests
  const origInfo = console.info;
  const origErr = console.error;
  const capturedLogs: string[] = [];
  console.info = (...a: unknown[]) => capturedLogs.push(JSON.stringify(a));
  console.error = (...a: unknown[]) => capturedLogs.push(JSON.stringify(a));

  try {
    // ── A. All 11 configured business routes (smtp capture mode) ─────────────
    for (const cat of ENQUIRY_CATEGORIES) {
      const route = cat.value;
      testedRoutes.add(route);
      await runScenario(`route:${route}`, async () => {
        setSmtpEnv("smtp");
        resetCapture();
        activeConfig = {
          emailRouting: {
            ...ROUTE_EMAILS,
            central: CENTRAL_EMAIL,
            default: DEFAULT_EMAIL,
          },
          contactEmail: CONTACT_EMAIL,
        };

        await sendEnquiryNotifications({
          referenceCode: `REF-${route.toUpperCase()}`,
          category: route,
          fullName: "Synthetic Tester",
          email: CUSTOMER_EMAIL,
          message: `Synthetic enquiry for ${route}`,
          payload: { syntheticKey: route },
        });

        assert(capturedMails.length === 2, `Expected 2 emails (internal + ack), got ${capturedMails.length}`);
        const internal = capturedMails[0];
        const ack = capturedMails[1];

        // Internal notification must target ONLY this route + central (no unrelated vertical, no customer!)
        const expectedRoute = ROUTE_EMAILS[route];
        assert(expectedRoute !== undefined, `Missing synthetic route mapping for ${route}`);
        assert(internal.to.length === 2, `Expected 2 internal recipients, got ${internal.to.length}`);
        assert(internal.to.includes(expectedRoute), `Missing route recipient for ${route}`);
        assert(internal.to.includes(CENTRAL_EMAIL), `Missing central admin copy for ${route}`);
        assert(!internal.to.includes(CUSTOMER_EMAIL), `Customer email leaked into internal recipients for ${route}`);
        assert(internal.cc === undefined && internal.bcc === undefined, `Unexpected CC/BCC on internal mail`);
        assert(internal.replyTo === CUSTOMER_EMAIL, `Expected replyTo=${CUSTOMER_EMAIL} on internal notification for ${route}`);

        // Ensure NO unrelated vertical leaked
        for (const [otherRoute, otherAddr] of Object.entries(ROUTE_EMAILS)) {
          if (otherRoute !== route) {
            assert(!internal.to.includes(otherAddr), `Cross-vertical leak: ${otherRoute} received ${route} enquiry!`);
          }
        }

        // Ack must target customer only, no CC/BCC, no replyTo
        assert(ack.to.length === 1 && ack.to[0] === CUSTOMER_EMAIL, `Unexpected ack recipient for ${route}`);
        assert(ack.cc === undefined && ack.bcc === undefined, `Unexpected CC/BCC on ack mail`);
        assert(ack.replyTo === undefined, `Unexpected replyTo on customer ack mail`);
        assert(ack.html.includes("https://synthetic.invalid"), `Canonical URL missing from ack`);

        return {
          route: `\`${route}\``,
          resolution: formatCaptured(internal.to),
          adminCopy: "Included (deduped)",
          fallback: "Not needed",
          result: "PASS",
        };
      });
    }

    // ── B. Verify 100% ENQUIRY_CATEGORIES coverage ───────────────────────────
    await runScenario("coverage:all_enquiry_categories", async () => {
      for (const cat of ENQUIRY_CATEGORIES) {
        assert(testedRoutes.has(cat.value), `Category ${cat.value} was not tested`);
      }
    });

    // ── C. Missing route-specific recipient -> Default Fallback ──────────────
    await runScenario("fallback:default_when_route_missing", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { default: DEFAULT_EMAIL, central: CENTRAL_EMAIL },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-FB-DEF",
        category: "education",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      const internal = capturedMails[0];
      assert(internal.to.length === 2, `Expected 2 recipients, got ${internal.to.length}`);
      assert(internal.to.includes(DEFAULT_EMAIL), "Expected default fallback recipient");
      assert(internal.to.includes(CENTRAL_EMAIL), "Expected central admin copy");
      return {
        route: "Missing route (`education`)",
        resolution: formatCaptured(internal.to),
        adminCopy: "Included",
        fallback: "Used `default`",
        result: "PASS",
      };
    });

    // ── D. Missing route AND default -> Contact Primary Email fallback ───────
    await runScenario("fallback:contact_email_when_default_missing", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { default: "", central: "" },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-FB-CONTACT",
        category: "tourism",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      const internal = capturedMails[0];
      assert(internal.to.length === 1 && internal.to[0] === CONTACT_EMAIL, "Expected contact email fallback");
      return {
        route: "Missing route + `default`",
        resolution: formatCaptured(internal.to),
        adminCopy: "Disabled",
        fallback: "Used `contact.email`",
        result: "PASS",
      };
    });

    // ── E. Central admin disabled / missing ──────────────────────────────────
    await runScenario("central:disabled_not_included", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { ayurvedic: ROUTE_EMAILS.ayurvedic, central: "" },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-NO-CENTRAL",
        category: "ayurvedic",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      const internal = capturedMails[0];
      assert(internal.to.length === 1 && internal.to[0] === ROUTE_EMAILS.ayurvedic, "Central should not be included");
      return {
        route: "Central disabled (`ayurvedic`)",
        resolution: formatCaptured(internal.to),
        adminCopy: "None",
        fallback: "Not needed",
        result: "PASS",
      };
    });

    // ── F. Duplicate recipient (case-insensitive) deduplicated ───────────────
    await runScenario("dedupe:case_insensitive_central_equals_route", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: {
          veterinary: "ROUTE-VETERINARY@SYNTHETIC.INVALID",
          central: "route-veterinary@synthetic.invalid",
        },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-DEDUPE",
        category: "veterinary",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      const internal = capturedMails[0];
      assert(internal.to.length === 1, `Duplicate recipient was not deduplicated: got ${internal.to.length}`);
      return {
        route: "Duplicate route + central",
        resolution: formatCaptured(internal.to),
        adminCopy: "Deduped to 1",
        fallback: "Not needed",
        result: "PASS",
      };
    });

    // ── G. Invalid & placeholder route recipients safely rejected ────────────
    await runScenario("invalid:bad_and_placeholder_route_ignored", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: {
          pharma_supply: "not-an-email",
          pharma_consultancy: "[placeholder: configure@example.com]",
          default: DEFAULT_EMAIL,
          central: "bad-central",
        },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-BAD1",
        category: "pharma_supply",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      await sendEnquiryNotifications({
        referenceCode: "REF-BAD2",
        category: "pharma_consultancy",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      assert(capturedMails.length === 4, `Expected 4 emails, got ${capturedMails.length}`);
      assert(capturedMails[0].to.length === 1 && capturedMails[0].to[0] === DEFAULT_EMAIL, "Bad route did not fall back");
      assert(capturedMails[2].to.length === 1 && capturedMails[2].to[0] === DEFAULT_EMAIL, "Placeholder route did not fall back");
      return {
        route: "Invalid / placeholder route",
        resolution: formatCaptured(capturedMails[0].to),
        adminCopy: "Invalid ignored",
        fallback: "Used `default`",
        result: "PASS",
      };
    });

    // ── H. EMAIL-ROUTE-01: Invalid & placeholder `default` + valid contact ───
    await runScenario("fallback:invalid_default_falls_back_to_contact_email", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { default: "invalid-default-addr", central: "" },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-INV-DEF",
        category: "general",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      assert(capturedMails.length === 2, `Expected 2 emails (internal fallback + ack), got ${capturedMails.length}`);
      assert(
        capturedMails[0].to.length === 1 && capturedMails[0].to[0] === CONTACT_EMAIL,
        `Invalid default did NOT fall back to contact.email (got ${JSON.stringify(capturedMails[0].to)})`
      );

      // Placeholder default must also fall back to valid contact.email
      resetCapture();
      activeConfig = {
        emailRouting: { default: "[placeholder: configure@example.com]", central: "" },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-PH-DEF",
        category: "general",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      assert(capturedMails.length === 2, `Expected 2 emails for placeholder default, got ${capturedMails.length}`);
      assert(
        capturedMails[0].to.length === 1 && capturedMails[0].to[0] === CONTACT_EMAIL,
        "Placeholder default did NOT fall back to contact.email"
      );
      return {
        route: "Invalid/placeholder `default` + valid contact",
        resolution: formatCaptured(capturedMails[0].to),
        adminCopy: "None",
        fallback: "Used `contact.email`",
        result: "PASS",
      };
    });

    // ── H2. EMAIL-ROUTE-01: Invalid `default` + invalid contact -> safe skip ─
    await runScenario("fallback:invalid_default_and_invalid_contact_skips_safely", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { default: "not-valid-default", central: "" },
        contactEmail: "[placeholder: bad-contact]",
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-BOTH-BAD",
        category: "general",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      assert(capturedMails.length === 1, `Expected 1 email (ack only), got ${capturedMails.length}`);
      assert(capturedMails[0].to[0] === CUSTOMER_EMAIL, "Only customer ack should be captured");
      return {
        route: "Invalid `default` + invalid contact",
        resolution: "(internal skipped; ack only)",
        adminCopy: "None",
        fallback: "Safe skip (0 invalid)",
        result: "PASS",
      };
    });

    // ── H3. EMAIL-ROUTE-01: Valid `default` wins over `contact.email` ────────
    await runScenario("fallback:valid_default_takes_precedence_over_contact", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { default: DEFAULT_EMAIL, central: "" },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-VALID-DEF",
        category: "general",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      assert(capturedMails.length === 2, `Expected 2 emails, got ${capturedMails.length}`);
      assert(
        capturedMails[0].to.length === 1 && capturedMails[0].to[0] === DEFAULT_EMAIL,
        "Valid default did not take precedence over contact.email"
      );
      return {
        route: "Valid `default` (no route)",
        resolution: formatCaptured(capturedMails[0].to),
        adminCopy: "None",
        fallback: "Used `default`",
        result: "PASS",
      };
    });

    // ── I2. EMAIL-ROUTE-02: replyTo normalization & injection rejection ──────
    await runScenario("replyto:normalized_and_rejects_malicious_inputs", async () => {
      setSmtpEnv("smtp");
      activeConfig = {
        emailRouting: { education: ROUTE_EMAILS.education },
        contactEmail: CONTACT_EMAIL,
      };

      // Valid mixed-case with whitespace -> lowercased & trimmed
      resetCapture();
      await sendEnquiryNotifications({
        referenceCode: "REF-RT-OK",
        category: "education",
        fullName: "Synthetic",
        email: "  Customer-Inquiry@Synthetic.Invalid  ",
        payload: {},
      });
      assert(capturedMails.length === 2, "Expected internal + ack for valid replyTo");
      assert(capturedMails[0].replyTo === CUSTOMER_EMAIL, `replyTo not normalized: ${String(capturedMails[0].replyTo)}`);
      assert(!capturedMails[0].to.includes(CUSTOMER_EMAIL), "Customer leaked into internal TO");
      assert(capturedMails[0].cc === undefined && capturedMails[0].bcc === undefined, "Unexpected CC/BCC");
      assert(capturedMails[1].replyTo === undefined, "replyTo should not be set on customer ack");

      // Missing, invalid, CRLF-injected, and multi-recipient customer emails -> replyTo omitted!
      const badInputs = [
        "",
        "not-an-email",
        "evil@synthetic.invalid\r\nBcc: victim@synthetic.invalid",
        "evil@synthetic.invalid\nCc: victim@synthetic.invalid",
        "one@synthetic.invalid,two@synthetic.invalid",
        "Name <evil@synthetic.invalid>",
        "[placeholder: test@synthetic.invalid]",
      ];
      for (const bad of badInputs) {
        resetCapture();
        await sendEnquiryNotifications({
          referenceCode: "REF-RT-BAD",
          category: "education",
          fullName: "Synthetic",
          email: bad,
          payload: {},
        });
        assert(capturedMails.length === 1, `Expected 1 internal email only for invalid customer email "${bad}"`);
        const internal = capturedMails[0];
        assert(internal.replyTo === undefined, `Malicious/invalid replyTo was NOT rejected: ${JSON.stringify(internal.replyTo)}`);
        assert(internal.to.length === 1 && internal.to[0] === ROUTE_EMAILS.education, "Internal routing altered by bad customer email");
        assert(internal.cc === undefined && internal.bcc === undefined, "Bad customer email injected CC/BCC");
      }

      return {
        route: "`replyTo` safety & CRLF checks",
        resolution: formatCaptured(capturedMails[0].to),
        adminCopy: "None",
        fallback: "Validated / rejected bad",
        result: "PASS",
      };
    });

    // ── I. Malicious customer payload & XSS injection ────────────────────────
    await runScenario("security:malicious_payload_and_xss_escaped", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { workforce_employer: ROUTE_EMAILS.workforce_employer },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-MAL",
        category: "workforce_employer",
        fullName: "<script>alert(1)</script>",
        email: CUSTOMER_EMAIL,
        message: "Hi <img src=x onerror=alert(2)>",
        payload: {
          to: "attacker@evil.invalid",
          cc: "attacker@evil.invalid",
          bcc: "attacker@evil.invalid",
          emailRouting: '{"default":"attacker@evil.invalid"}',
        },
      });
      const internal = capturedMails[0];
      assert(internal.to.length === 1 && internal.to[0] === ROUTE_EMAILS.workforce_employer, "Payload hijacked TO");
      assert(internal.cc === undefined && internal.bcc === undefined, "Payload injected CC/BCC");
      assert(!internal.html.includes("<script>"), "Unescaped <script> in HTML body!");
      assert(!internal.html.includes("<img src=x"), "Unescaped <img> in HTML body!");
      return {
        route: "Malicious payload / XSS",
        resolution: formatCaptured(internal.to),
        adminCopy: "None",
        fallback: "Blocked hijack",
        result: "PASS",
      };
    });

    // ── J. Empty internal recipient list ─────────────────────────────────────
    await runScenario("empty:no_internal_recipients", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      activeConfig = {
        emailRouting: { default: "", central: "" },
        contactEmail: "",
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-EMPTY",
        category: "partnership",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      // Only customer ack should be attempted; internal notification safely skipped
      assert(capturedMails.length === 1, `Expected 1 email (ack only), got ${capturedMails.length}`);
      assert(capturedMails[0].to[0] === CUSTOMER_EMAIL, "Ack did not target customer");
      return {
        route: "Empty internal recipients",
        resolution: "(internal skipped; ack only)",
        adminCopy: "None",
        fallback: "None configured",
        result: "PASS",
      };
    });

    // ── K. Transport failure retry & graceful error handling ─────────────────
    await runScenario("resilience:transport_failure_retries_once", async () => {
      setSmtpEnv("smtp");
      resetCapture();
      failTransport = true;
      activeConfig = {
        emailRouting: { general: ROUTE_EMAILS.general },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-FAIL",
        category: "general",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      // 2 emails x 2 attempts each = 4 sendAttempts, zero uncaught exceptions
      assert(sendAttempts === 4, `Expected 4 retry attempts (2 mails x 2), got ${sendAttempts}`);
      assert(capturedMails.length === 0, "Failed transport must not report captured mail");
      return {
        route: "Transport failure (retry)",
        resolution: "Retried 1x/mail, safe catch",
        adminCopy: "None",
        fallback: "Logged redacted",
        result: "PASS",
      };
    });

    // ── L. EMAIL_MODE=test diversion (zero real recipients contacted!) ───────
    await runScenario("test_mode:diverts_all_to_test_inbox", async () => {
      setSmtpEnv("test", TEST_INBOX);
      resetCapture();
      assert(getEmailMode() === "test", "Expected EMAIL_MODE=test");
      activeConfig = {
        emailRouting: { guide_assistance: ROUTE_EMAILS.guide_assistance, central: CENTRAL_EMAIL },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-TESTMODE",
        category: "guide_assistance",
        fullName: "Synthetic Guest",
        email: CUSTOMER_EMAIL,
        payload: { city: "Moscow" },
      });
      assert(capturedMails.length === 2, `Expected 2 diverted emails, got ${capturedMails.length}`);
      for (const m of capturedMails) {
        assert(m.to.length === 1 && m.to[0] === TEST_INBOX, "Test mode did NOT divert strictly to TEST_INBOX!");
        assert(m.cc === undefined && m.bcc === undefined, "Test mode included CC/BCC!");
        assert(m.subject.startsWith("[TEST] "), "Test mode missing [TEST] subject prefix!");
        assert(m.html.includes("EMAIL_MODE=test"), "Test mode missing diversion banner!");
        assert(!m.to.includes(ROUTE_EMAILS.guide_assistance) && !m.to.includes(CUSTOMER_EMAIL) && !m.to.includes(CENTRAL_EMAIL), "Real recipient leaked in test mode!");
      }
      return {
        route: "`EMAIL_MODE=test` diversion",
        resolution: "diverted:test-inbox (x2)",
        adminCopy: "Diverted safely",
        fallback: "No real recipient hit",
        result: "PASS",
      };
    });

    // ── M. EMAIL_MODE=test with missing EMAIL_TEST_RECIPIENT -> 0 sends ──────
    await runScenario("test_mode:missing_recipient_skips_safely", async () => {
      setSmtpEnv("test", "");
      resetCapture();
      activeConfig = {
        emailRouting: { tourism: ROUTE_EMAILS.tourism },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-TEST-EMPTY",
        category: "tourism",
        fullName: "Synthetic",
        email: CUSTOMER_EMAIL,
        payload: {},
      });
      assert(sendAttempts === 0 && capturedMails.length === 0, "Missing EMAIL_TEST_RECIPIENT must skip all sends!");
      return {
        route: "`EMAIL_MODE=test` (no inbox)",
        resolution: "(0 sends — aborted safely)",
        adminCopy: "Skipped",
        fallback: "Safe abort",
        result: "PASS",
      };
    });

    // ── N. EMAIL_MODE=log -> 0 sends & zero PII in logs ──────────────────────
    await runScenario("log_mode:zero_sends_and_pii_redacted", async () => {
      capturedLogs.length = 0;
      setSmtpEnv("log");
      resetCapture();
      activeConfig = {
        emailRouting: { education: ROUTE_EMAILS.education },
        contactEmail: CONTACT_EMAIL,
      };
      await sendEnquiryNotifications({
        referenceCode: "REF-LOG",
        category: "education",
        fullName: "SecretNameShouldNotLog",
        email: CUSTOMER_EMAIL,
        message: "SecretCustomerMessageShouldNotLog",
        payload: {},
      });
      assert(sendAttempts === 0 && capturedMails.length === 0, "Log mode must never call sendMail!");
      const joined = capturedLogs.join("\n");
      assert(!joined.includes(CUSTOMER_EMAIL), "Customer email leaked into log mode stdout!");
      assert(!joined.includes("SecretCustomerMessageShouldNotLog"), "Message body leaked into log mode stdout!");
      assert(!joined.includes(ROUTE_EMAILS.education), "Full business email leaked into log mode stdout!");
      return {
        route: "`EMAIL_MODE=log` (PII check)",
        resolution: "(0 sends — domain redacted)",
        adminCopy: "N/A",
        fallback: "PII-free logs",
        result: "PASS",
      };
    });

    // ── O. Verify zero outbound network attempts occurred ────────────────────
    await runScenario("safety:zero_outbound_network_attempts", async () => {
      assert(networkAttempts === 0, `Detected ${networkAttempts} real outbound network attempts!`);
    });
  } finally {
    console.info = origInfo;
    console.error = origErr;
    net.Socket.prototype.connect = origNetConnect;
    (tls as unknown as { connect: typeof origTlsConnect }).connect = origTlsConnect;
    (nodemailer as unknown as { createTransport: typeof nodemailer.createTransport }).createTransport = origCreateTransport;
    (prisma.brandingSetting as unknown as { findUnique: typeof origBrandingFind }).findUnique = origBrandingFind;
    (prisma.siteSetting as unknown as { findMany: typeof origSiteFindMany }).findMany = origSiteFindMany;
  }

  // ── 5. Render structured report table ──────────────────────────────────────
  const mdLines = [
    "### Email Routing Validation Report (Zero Outbound Emails)",
    "",
    "| Route | Recipient resolution | Admin copy | Fallback | Result |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...rows.map((r) => `| ${r.route} | ${r.resolution} | ${r.adminCopy} | ${r.fallback} | **${r.result}** |`),
    "",
    `- **Routes tested:** ${testedRoutes.size} / ${ENQUIRY_CATEGORIES.length} (all 6 business verticals + partnership + general)`,
    `- **Scenarios passed:** ${scenariosPassed}`,
    `- **Scenarios failed:** ${scenariosFailed}`,
    `- **Real outbound emails sent:** **0**`,
    `- **Outbound network connection attempts:** **${networkAttempts}**`,
  ];

  if (findings.length > 0) {
    mdLines.push("", "### Code Observations / Findings");
    for (const f of findings) {
      mdLines.push(`- **[${f.severity}] ${f.id}:** ${f.note}`);
    }
  }

  const report = mdLines.join("\n");
  console.log("\n" + report);

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + "\n");
  }
  if (process.env.GITHUB_ACTIONS === "true") {
    console.log(
      `::notice title=Email-Routing-Summary::routes=${testedRoutes.size}/${ENQUIRY_CATEGORIES.length} passed=${scenariosPassed} failed=${scenariosFailed} outbound_emails=0 network_attempts=${networkAttempts}`
    );
  }

  if (scenariosFailed > 0 || networkAttempts > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("FATAL:", (err as Error).message);
  process.exit(1);
});
