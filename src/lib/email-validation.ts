/**
 * Shared strict email validation helpers used across both:
 *   - Notification routing (`src/lib/email.ts`)
 *   - Admin Site Settings API (`src/app/api/admin/settings/route.ts`)
 *
 * Rejects CRLF/header-injection characters, comma/semicolon-separated lists,
 * display-name wrappers (`Name <email>`), and `[placeholder]` values.
 */

export function isValidStrictEmail(val: string): boolean {
  return (
    val.length > 0 &&
    !/[\r\n,;<>]/.test(val) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) &&
    !/\[placeholder/i.test(val)
  );
}

export function normalizeSafeEmail(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!isValidStrictEmail(trimmed)) return undefined;
  return trimmed.toLowerCase();
}

export function validateOptionalSettingsEmail(
  raw: unknown,
  fieldLabel: string
): { ok: true; value: string } | { ok: false; error: string } {
  const s = String(raw ?? "").trim();
  if (!s) return { ok: true, value: "" };

  if (/[\r\n]/.test(s)) {
    return { ok: false, error: `Field "${fieldLabel}" must not contain line breaks.` };
  }
  if (/[,;]/.test(s)) {
    return { ok: false, error: `Field "${fieldLabel}" must contain only one email address.` };
  }
  if (/[<>]/.test(s)) {
    return { ok: false, error: `Field "${fieldLabel}" must be a plain email address without display name brackets.` };
  }
  if (/\[placeholder/i.test(s)) {
    return { ok: false, error: `Field "${fieldLabel}" cannot contain a placeholder value. Enter a real email or leave blank.` };
  }
  if (!isValidStrictEmail(s)) {
    return { ok: false, error: `Field "${fieldLabel}" is not a valid email address.` };
  }
  return { ok: true, value: s };
}

export function validateSettingsEmailFields(
  body: Record<string, unknown>
): { ok: true } | { ok: false; field: string; error: string } {
  const rawRouting = body.emailRouting;
  if (rawRouting !== undefined) {
    if (typeof rawRouting !== "object" || rawRouting === null || Array.isArray(rawRouting)) {
      return { ok: false, field: "emailRouting", error: "Invalid emailRouting payload." };
    }
    for (const [k, v] of Object.entries(rawRouting as Record<string, unknown>)) {
      const check = validateOptionalSettingsEmail(v, `emailRouting.${k}`);
      if (!check.ok) {
        return { ok: false, field: `emailRouting.${k}`, error: check.error };
      }
    }
  }

  const rawContact = body.contact;
  if (rawContact !== undefined) {
    if (typeof rawContact !== "object" || rawContact === null || Array.isArray(rawContact)) {
      return { ok: false, field: "contact", error: "Invalid contact payload." };
    }
    const c = rawContact as Record<string, unknown>;
    if ("email" in c) {
      const check = validateOptionalSettingsEmail(c.email, "contact.email");
      if (!check.ok) {
        return { ok: false, field: "contact.email", error: check.error };
      }
    }
    if ("secondaryEmail" in c) {
      const check = validateOptionalSettingsEmail(c.secondaryEmail, "contact.secondaryEmail");
      if (!check.ok) {
        return { ok: false, field: "contact.secondaryEmail", error: check.error };
      }
    }
  }

  return { ok: true };
}
