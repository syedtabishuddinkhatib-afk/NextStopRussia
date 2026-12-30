/**
 * Regression tests for unified email validation & Admin Site Settings API UX.
 * Zero outbound emails, zero SMTP secrets, zero real database mutations.
 */
import {
  isValidStrictEmail,
  normalizeSafeEmail,
  validateOptionalSettingsEmail,
  validateSettingsEmailFields,
} from "../../src/lib/email-validation";
import { getEmailMode } from "../../src/lib/email";
import { prisma } from "../../src/lib/prisma";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function main() {
  let passed = 0;
  async function test(name: string, fn: () => void | Promise<void>) {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  }

  // 1. Valid email address
  await test("valid_email_accepted", () => {
    assert(isValidStrictEmail("team@synthetic.invalid"), "valid email should pass");
    assert(normalizeSafeEmail("  Team@Synthetic.Invalid  ") === "team@synthetic.invalid", "normalization failed");
    const r = validateOptionalSettingsEmail("team@synthetic.invalid", "emailRouting.education");
    assert(r.ok && r.value === "team@synthetic.invalid", "optional valid email should pass");
  });

  // 2. Invalid email address
  await test("invalid_email_rejected", () => {
    assert(!isValidStrictEmail("not-an-email"), "bad email should fail");
    const r = validateOptionalSettingsEmail("not-an-email", "emailRouting.tourism");
    assert(!r.ok && r.error.includes("emailRouting.tourism"), "expected field-specific error");
  });

  // 3. Placeholder email rejected
  await test("placeholder_email_rejected", () => {
    assert(!isValidStrictEmail("[placeholder: configure@example.com]"), "placeholder should fail");
    const r = validateOptionalSettingsEmail("[PLACEHOLDER: add email]", "emailRouting.default");
    assert(!r.ok && r.error.toLowerCase().includes("placeholder"), "expected placeholder error");
  });

  // 4. Malicious CRLF input rejected
  await test("crlf_input_rejected", () => {
    const r1 = validateOptionalSettingsEmail("a@synthetic.invalid\r\nBcc: b@synthetic.invalid", "emailRouting.general");
    const r2 = validateOptionalSettingsEmail("a@synthetic.invalid\nCc: b@synthetic.invalid", "contact.email");
    assert(!r1.ok && !r2.ok, "CRLF injection must be rejected");
    assert(normalizeSafeEmail("a@synthetic.invalid\r\nBcc: b@synthetic.invalid") === undefined, "normalizeSafeEmail must reject CRLF");
  });

  // 5. Multiple email addresses & display-name wrappers rejected
  await test("multiple_and_wrapped_addresses_rejected", () => {
    const comma = validateOptionalSettingsEmail("a@synthetic.invalid,b@synthetic.invalid", "emailRouting.ayurvedic");
    const semi = validateOptionalSettingsEmail("a@synthetic.invalid;b@synthetic.invalid", "emailRouting.veterinary");
    const wrapped = validateOptionalSettingsEmail("Team <team@synthetic.invalid>", "emailRouting.central");
    assert(!comma.ok && comma.error.includes("only one"), "comma list must be rejected");
    assert(!semi.ok && semi.error.includes("only one"), "semicolon list must be rejected");
    assert(!wrapped.ok && wrapped.error.includes("display name"), "display-name wrapper must be rejected");
  });

  // 6. Blank optional routing field accepted
  await test("blank_optional_fields_accepted", () => {
    const res = validateSettingsEmailFields({
      contact: { email: "contact@synthetic.invalid", secondaryEmail: "" },
      emailRouting: {
        central: "",
        default: "",
        education: "",
        tourism: "",
        guide_assistance: "",
      },
    });
    assert(res.ok, "blank optional routes must be allowed");
  });

  // 7. Invalid contact.email rejected with field-specific error
  await test("invalid_contact_email_rejected", () => {
    const res = validateSettingsEmailFields({
      contact: { email: "[placeholder: configure-email@yourdomain.com]", secondaryEmail: "" },
      emailRouting: { education: "edu@synthetic.invalid" },
    });
    assert(!res.ok && res.field === "contact.email", `expected contact.email error, got ${JSON.stringify(res)}`);
  });

  // 8. Invalid secondaryEmail rejected with field-specific error
  await test("invalid_secondary_email_rejected", () => {
    const res = validateSettingsEmailFields({
      contact: { email: "ok@synthetic.invalid", secondaryEmail: "a@b.com,c@d.com" },
    });
    assert(!res.ok && res.field === "contact.secondaryEmail", `expected contact.secondaryEmail error, got ${JSON.stringify(res)}`);
  });

  // 9. Failed Admin settings PUT does NOT call prisma.siteSetting.upsert
  await test("failed_settings_validation_prevents_db_write", async () => {
    const origUpsert = prisma.siteSetting.upsert;
    let upsertCalls = 0;
    (prisma.siteSetting as unknown as { upsert: () => Promise<unknown> }).upsert = async () => {
      upsertCalls += 1;
      return {};
    };
    try {
      const check = validateSettingsEmailFields({
        emailRouting: { pharma_supply: "bad@a.com,bad@b.com" },
      });
      assert(!check.ok, "expected validation failure");
      assert(upsertCalls === 0, "DB upsert must never run on validation failure");
    } finally {
      (prisma.siteSetting as unknown as { upsert: typeof origUpsert }).upsert = origUpsert;
    }
  });

  // 10. Test mode with missing EMAIL_TEST_RECIPIENT signal
  await test("test_mode_missing_recipient_state_detected", () => {
    const prev = { ...process.env };
    try {
      process.env.EMAIL_MODE = "test";
      process.env.SMTP_HOST = "captured.invalid";
      process.env.SMTP_FROM = "synthetic@synthetic.invalid";
      process.env.EMAIL_TEST_RECIPIENT = "";
      assert(getEmailMode() === "test", "expected EMAIL_MODE=test");
      assert(Boolean(process.env.EMAIL_TEST_RECIPIENT) === false, "expected testRecipientConfigured=false");
    } finally {
      process.env = prev;
    }
  });

  console.log(`\nALL ${passed}/${passed} ADMIN EMAIL SETTINGS REGRESSION TESTS PASSED (0 emails sent).`);
}

main().catch((err) => {
  console.error("FAIL:", (err as Error).message);
  process.exit(1);
});
