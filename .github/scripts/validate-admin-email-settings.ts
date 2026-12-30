/**
 * Regression tests exercising the REAL Admin Site Settings GET & PUT route handlers
 * (`handleSettingsGet` / `handleSettingsPut` from `src/app/api/admin/settings/route.ts`)
 * and unified email validation helpers.
 *
 * Safety:
 *  - Auth, Prisma upsert, audit log, and revalidation are mocked in memory.
 *  - TCP/TLS sockets are hard-blocked (zero outbound network / email possible).
 *  - Zero real database writes, zero real secrets, zero emails sent.
 */
import net from "net";
import tls from "tls";
import { NextResponse } from "next/server";
import {
  isValidStrictEmail,
  normalizeSafeEmail,
  validateSettingsEmailFields,
} from "../../src/lib/email-validation";
import {
  handleSettingsGet,
  handleSettingsPut,
  type SettingsRouteDeps,
} from "../../src/lib/admin-settings-handler";
import { DEFAULT_SITE_SETTINGS } from "../../src/lib/data";

// Hard-block any outbound network calls
let networkAttempts = 0;
const origNetConnect = net.Socket.prototype.connect;
const origTlsConnect = tls.connect;
net.Socket.prototype.connect = function () {
  networkAttempts += 1;
  throw new Error("NETWORK_BLOCKED during settings regression test");
} as typeof net.Socket.prototype.connect;
(tls as unknown as { connect: () => never }).connect = () => {
  networkAttempts += 1;
  throw new Error("NETWORK_BLOCKED during settings regression test");
};

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

const MOCK_ADMIN_USER = {
  id: "mock-super-admin",
  email: "admin@synthetic.invalid",
  name: "Mock Super Admin",
  roleId: "role-super",
  roleSlug: "super_admin",
  roleName: "Super Admin",
  permissions: ["*"],
  mustChangePassword: false,
  isActive: true,
};

function makeDeps(opts?: { unauthorized?: boolean }) {
  const upserts: Array<{ key: string; value: Record<string, unknown> }> = [];
  let auditCalls = 0;
  let revalidateCalls = 0;

  const deps: SettingsRouteDeps = {
    requireApiAuthFn: async () => {
      if (opts?.unauthorized) {
        return {
          user: null,
          errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
        };
      }
      return { user: MOCK_ADMIN_USER, errorResponse: null };
    },
    upsertSettingFn: async (args) => {
      upserts.push({
        key: args.where.key,
        value: JSON.parse(args.update.valueJson) as Record<string, unknown>,
      });
      return {};
    },
    logActivityFn: async () => {
      auditCalls += 1;
    },
    revalidateFn: () => {
      revalidateCalls += 1;
    },
    getSiteSettingsFn: async () => JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
  };

  return { deps, upserts, getAuditCalls: () => auditCalls, getRevalidateCalls: () => revalidateCalls };
}

function makePutRequest(payload: unknown): Request {
  return new Request("https://synthetic.invalid/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

function makeGetRequest(): Request {
  return new Request("https://synthetic.invalid/api/admin/settings", { method: "GET" });
}

async function main() {
  let passed = 0;
  async function test(name: string, fn: () => void | Promise<void>) {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  }

  try {
    // 1. Direct helper sanity: valid & normalization
    await test("helper_valid_and_normalization", () => {
      assert(isValidStrictEmail("team@synthetic.invalid"), "valid email should pass");
      assert(normalizeSafeEmail("  Team@Synthetic.Invalid  ") === "team@synthetic.invalid", "normalization failed");
      assert(normalizeSafeEmail("a@synthetic.invalid\r\nBcc: b@synthetic.invalid") === undefined, "CRLF must fail");
    });

    // 2. Real PUT handler: invalid multi-address emailRouting -> HTTP 400 + 0 upserts
    await test("put_rejects_comma_separated_email_with_400_and_zero_upserts", async () => {
      const m = makeDeps();
      const res = await handleSettingsPut(
        makePutRequest({ emailRouting: { pharma_supply: "bad@a.invalid,bad@b.invalid" } }),
        m.deps
      );
      const data = await res.json();
      assert(res.status === 400, `expected 400, got ${res.status}`);
      assert(data.field === "emailRouting.pharma_supply", `unexpected field: ${data.field}`);
      assert(String(data.error).includes("only one"), `unexpected error: ${data.error}`);
      assert(m.upserts.length === 0, "Prisma upsert must NOT be called on HTTP 400");
      assert(m.getAuditCalls() === 0 && m.getRevalidateCalls() === 0, "side effects must NOT run on 400");
    });

    // 3. Real PUT handler: semicolon list, display-name wrapper, CRLF, invalid syntax -> HTTP 400 + 0 upserts
    await test("put_rejects_semicolon_wrapper_crlf_and_invalid_addresses", async () => {
      const cases = [
        { key: "veterinary", val: "a@synthetic.invalid;b@synthetic.invalid", expectSub: "only one" },
        { key: "central", val: "Admin <admin@synthetic.invalid>", expectSub: "display name" },
        { key: "general", val: "a@synthetic.invalid\r\nBcc: victim@synthetic.invalid", expectSub: "line breaks" },
        { key: "tourism", val: "not-an-email", expectSub: "not a valid email" },
        { key: "default", val: "[PLACEHOLDER: add email]", expectSub: "placeholder" },
      ];
      for (const c of cases) {
        const m = makeDeps();
        const res = await handleSettingsPut(
          makePutRequest({ emailRouting: { [c.key]: c.val } }),
          m.deps
        );
        const data = await res.json();
        assert(res.status === 400, `${c.key}: expected 400, got ${res.status}`);
        assert(data.field === `emailRouting.${c.key}`, `${c.key}: wrong field ${data.field}`);
        assert(String(data.error).toLowerCase().includes(c.expectSub), `${c.key}: unexpected error "${data.error}"`);
        assert(m.upserts.length === 0, `${c.key}: upsert MUST NOT run on invalid input`);
      }
    });

    // 4. Real PUT handler: invalid contact.email & contact.secondaryEmail -> HTTP 400 + 0 upserts
    await test("put_rejects_invalid_contact_and_secondary_emails", async () => {
      const m1 = makeDeps();
      const r1 = await handleSettingsPut(
        makePutRequest({ contact: { email: "[placeholder: configure@yourdomain.com]", secondaryEmail: "" } }),
        m1.deps
      );
      const d1 = await r1.json();
      assert(r1.status === 400 && d1.field === "contact.email" && m1.upserts.length === 0, "contact.email must fail with 400 and 0 upserts");

      const m2 = makeDeps();
      const r2 = await handleSettingsPut(
        makePutRequest({ contact: { email: "ok@synthetic.invalid", secondaryEmail: "a@b.invalid,c@d.invalid" } }),
        m2.deps
      );
      const d2 = await r2.json();
      assert(r2.status === 400 && d2.field === "contact.secondaryEmail" && m2.upserts.length === 0, "secondaryEmail must fail with 400 and 0 upserts");
    });

    // 5. Real PUT handler: valid-input control test (incl. blank optional routes) -> HTTP 200 + upsert called!
    await test("put_valid_payload_saves_via_upsert_and_allows_blank_optional_routes", async () => {
      const m = makeDeps();
      const res = await handleSettingsPut(
        makePutRequest({
          contact: { email: "contact@synthetic.invalid", secondaryEmail: "" },
          emailRouting: {
            central: "central@synthetic.invalid",
            default: "",
            education: "edu@synthetic.invalid",
            tourism: "",
            guide_assistance: "",
          },
          unknownInjectedKey: { foo: "bar" },
        }),
        m.deps
      );
      const data = await res.json();
      assert(res.status === 200, `expected 200, got ${res.status}: ${JSON.stringify(data)}`);
      assert(m.upserts.length === 2, `expected exactly 2 upserts (contact + emailRouting), got ${m.upserts.length}`);
      assert(m.upserts[0].key === "contact" && m.upserts[1].key === "emailRouting", "unexpected upsert keys");
      assert(m.upserts[1].value.education === "edu@synthetic.invalid", "valid education route not passed to upsert");
      assert(m.upserts[1].value.tourism === "", "blank optional tourism route not preserved");
      assert(m.getAuditCalls() === 1, "audit log should be called once on valid save");
      assert(m.getRevalidateCalls() === 1, "revalidate should be called once on valid save");
    });

    // 6. Real PUT handler: unauthorized request -> HTTP 401 + 0 upserts
    await test("put_unauthorized_returns_401_and_zero_upserts", async () => {
      const m = makeDeps({ unauthorized: true });
      const res = await handleSettingsPut(
        makePutRequest({ emailRouting: { education: "edu@synthetic.invalid" } }),
        m.deps
      );
      assert(res.status === 401, `expected 401, got ${res.status}`);
      assert(m.upserts.length === 0, "upsert must NOT run when unauthorized");
    });

    // 7. Real PUT handler: malformed/array body -> HTTP 400 + 0 upserts
    await test("put_rejects_non_object_payload", async () => {
      const m = makeDeps();
      const res = await handleSettingsPut(makePutRequest(["not", "an", "object"]), m.deps);
      assert(res.status === 400 && m.upserts.length === 0, "array payload must fail with 400 and 0 upserts");
    });

    // 8. Real GET handler: test mode with missing EMAIL_TEST_RECIPIENT (and zero secret leakage)
    await test("get_reports_test_mode_missing_recipient_without_leaking_secrets", async () => {
      const prev = { ...process.env };
      try {
        process.env.EMAIL_MODE = "test";
        process.env.SMTP_HOST = "captured.invalid";
        process.env.SMTP_FROM = "synthetic@synthetic.invalid";
        process.env.SMTP_PASS = "DO_NOT_LEAK_THIS_SENTINEL";
        process.env.EMAIL_TEST_RECIPIENT = "";
        const m = makeDeps();
        const res = await handleSettingsGet(makeGetRequest(), m.deps);
        const rawText = await res.text();
        const data = JSON.parse(rawText);
        assert(res.status === 200, `expected 200, got ${res.status}`);
        assert(data.emailMode === "test", `expected emailMode=test, got ${data.emailMode}`);
        assert(data.smtpConfigured === true, "expected smtpConfigured=true");
        assert(data.testRecipientConfigured === false, "expected testRecipientConfigured=false");
        assert(!rawText.includes("DO_NOT_LEAK_THIS_SENTINEL"), "SMTP_PASS leaked into GET response!");
      } finally {
        process.env = prev;
      }
    });

    // 9. Helper edge check (all-valid multi-field object)
    await test("helper_accepts_all_blank_optional_routes", () => {
      const check = validateSettingsEmailFields({
        contact: { email: "", secondaryEmail: "" },
        emailRouting: { central: "", default: "", education: "" },
      });
      assert(check.ok, "blank fields should remain valid");
    });

    assert(networkAttempts === 0, `expected 0 network attempts, got ${networkAttempts}`);
    console.log(`\nALL ${passed}/${passed} REAL HANDLER & SETTINGS REGRESSION TESTS PASSED (0 DB writes, 0 network calls, 0 emails sent).`);
  } finally {
    net.Socket.prototype.connect = origNetConnect;
    (tls as unknown as { connect: typeof origTlsConnect }).connect = origTlsConnect;
  }
}

main().catch((err) => {
  console.error("FAIL:", (err as Error).message);
  process.exit(1);
});
