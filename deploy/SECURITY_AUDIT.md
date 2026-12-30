# Production Security Audit Report (Phase 5.4)

> **Important Disclaimer:** This is an internal source-code, configuration, and automated-CI security audit performed during Phase 5 preparation. **It is NOT a formal third-party penetration test**, and the application must not be advertised as having passed an external penetration test unless one is independently commissioned.

---

## 1. Summary of Findings & Fixes Applied

| ID | Severity | Area | Finding | Status |
| :--- | :--- | :--- | :--- | :--- |
| SEC-01 | **High** | Authorisation (`users`) | `PATCH /api/admin/users` did not revoke active sessions on deactivation or role change, lacked explicit self-deactivation guard, and lacked input-length/object validation. | **FIXED** (`phase5-production-readiness`) — revokes sessions immediately on deactivate/role change, blocks self-deactivation, validates payload. |
| SEC-02 | **Medium** | Authentication (`change-password`) | Password change did not invalidate other active sessions on compromised devices (unlike `reset-password`). | **FIXED** — revokes all existing sessions in a `$transaction` and issues a fresh session cookie for the caller. |
| SEC-03 | **Medium** | Brute-force (`login`) | Login rate limiter checked IP only (`10 / 15m`), allowing distributed credential spraying against a single admin email. | **FIXED** — added secondary per-email bucket (`max(RATE_LIMIT_LOGIN_MAX, 15) / 15m`). |
| SEC-04 | **Medium** | PII Exposure (`email.ts`) | Log-only email mode printed customer email addresses (`to`) and 240-char message previews to container stdout logs. | **FIXED** — redacted to recipient domains + metadata only (`kind`, `referenceCode`, `category`); added `EMAIL_MODE=test` to prevent accidental emails to customers during testing. |
| SEC-05 | **Medium** | CSP (`next.config.ts`) | Production `Content-Security-Policy` included `'unsafe-eval'` in `script-src`. | **FIXED** — `'unsafe-eval'` now enabled in development only; removed in production. |
| SEC-06 | **Low** | Settings validation (`settings`) | `PUT /api/admin/settings` accepted arbitrary unvalidated strings in `emailRouting`. | **FIXED** — rejects malformed non-placeholder email addresses. |
| SEC-07 | **Low** | Process-local Rate Limiter | `checkRateLimit` uses an in-memory `Map` (resets on container restart, single-replica only). | **ACCEPTED (Documented)** — suitable for single-instance deployment; move to shared store (e.g., Redis) or WAF/edge rate limiting before scaling horizontally. |
| SEC-08 | **Low** | CSP `'unsafe-inline'` | Next.js App Router emits inline scripts/styles requiring `'unsafe-inline'` without nonce middleware. | **ACCEPTED (Documented)** — mitigated by `sanitizeHtml()` allowlist on all 3 `dangerouslySetInnerHTML` sites, `nosniff`, `SAMEORIGIN`, and strict upload sandbox CSP. |
| SEC-09 | **Low** | `verifySameOrigin` missing `Origin` | Non-browser clients without an `Origin` header pass `verifySameOrigin()`. | **ACCEPTED (Documented)** — modern browsers send `Origin` on cross-origin mutations, AND `SameSite=Lax` + `HttpOnly` + `Secure` cookies protect session requests. |
| SEC-10 | **Info** | `activityLog` failed login | Failed logins record attempted email strings inside admin-only `ActivityLog`. | **INFO** — protected by `VIEW_AUDIT_LOGS` / Super Admin auth; apply retention pruning as logs grow. |
| SEC-11 | **Info** | Docker Base & Dependencies | GitHub Actions v4 emits Node 20 deprecation warnings on runners; keep base images (`node:22-alpine`, `postgres:16-alpine`, `caddy:2-alpine`) updated regularly via rebuilds. | **INFO** — schedule periodic `npm audit` and image rebuilds. |

---

## 2. Detailed Control Verification Matrix

### Admin Authentication
- **Password hashing:** Node built-in `crypto.scryptSync` with per-user random 16-byte salt and `crypto.timingSafeEqual` verification (`src/lib/security.ts`). **OK**
- **Password strength:** Minimum 10 chars, upper, lower, digit required. **OK**
- **Session generation & storage:** 32 random bytes (`crypto.randomBytes(32)`), stored **only as SHA-256 hash** in `Session.tokenHash`. **OK**
- **Session expiration:** 7-day expiry, expired rows deleted on read. **OK**
- **Cookies:** `httpOnly: true`, `sameSite: "lax"`, `secure: true` in production (`NODE_ENV=production`). **OK**
- **Logout:** Deletes DB session row + clears cookie. **OK**
- **Forced initial password change:** Enforced by `requireApiAuth()` (`HTTP 403 MUST_CHANGE_PASSWORD`). **OK**
- **Password reset:** 1-hour expiry, SHA-256 hashed token, generic non-enumerating message, revokes all sessions inside `$transaction`. **OK**
- **Password change:** Now revokes all other active sessions & rotates current cookie (**SEC-02 fixed**). **OK**
- **Brute-force protection:** Per-IP + per-email rate limits (**SEC-03 fixed**). **OK**

### Authorisation (RBAC)
- Roles seeded: `super_admin`, `content_manager`, `enquiry_manager`.
- All `/api/admin/*` endpoints call `requireApiAuth(req, PERMISSION)` server-side; `/admin/*` pages return `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`.
- Deactivation and role changes revoke active sessions immediately (**SEC-01 fixed**).
- Self-deactivation blocked (**SEC-01 fixed**).

### Public Website Surface
- **SQL injection:** Zero `$queryRaw` / `$executeRaw` anywhere in `src/`; all DB access uses parameterized Prisma ORM queries. **OK**
- **XSS:** Zero `innerHTML`/`eval()`; all 3 `dangerouslySetInnerHTML` usages pass through strict allowlist `sanitizeHtml()` (blocks `<script>`, `<svg>`, `<iframe>`, `javascript:` URLs, event handlers). **OK**
- **CSRF:** Origin check (`verifySameOrigin`) + `SameSite=Lax` cookies. **OK**
- **Spam protection:** Honeypot field (`website`), duplicate-submission suppression (5-minute `dedupeHash`), rate limiting, Zod validation, mandatory `privacyConsent`. **OK**
- **File uploads & attachments:**
  - Media (`/api/admin/media`): auth required, magic-byte validation, `sharp` re-encoding to WebP, storage quota guard (`MAX_UPLOADS_STORAGE_MB`, HTTP `507`).
  - Public `/uploads/[filename]`: strict filename allowlist regex, path-traversal guard, MIME allowlist, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`.
  - Customer attachments (`/api/enquiries/attachment`): rate limited, 5 MB max, magic-byte check (PDF/PNG/JPG/WebP), random filename, storage quota guard (`MAX_ATTACHMENTS_STORAGE_MB`, HTTP `507`).
  - Downloading attachments (`/api/admin/enquiries/attachment/[filename]`): **requires `MANAGE_ENQUIRIES` auth**, strict `^itin-[0-9]+-[a-f0-9]+\.(pdf|png|jpg|webp)$` regex, path-traversal guard, `Content-Disposition: attachment`, `no-store`. **OK**
- **CSV export:** `escapeCsvCell()` neutralises formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`). **OK**

### Infrastructure
- **Environment secrets:** `.env` gitignored and `.dockerignore`-excluded; `Dockerfile` also strips any traced `.env*`; SMTP/DB/session secrets stay strictly server-side.
- **Container privileges:** `app` runs as non-root `nextjs` (UID `1001`).
- **Network isolation:** Only Caddy (`80`/`443`) binds host ports; PostgreSQL (`5432`) and Next.js (`3000`) are internal-only on private Docker bridge network.
- **TLS & headers:** Caddy manages automatic Let's Encrypt TLS + `-Server` + security headers; Next.js sets `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`.
- **Backups:** Authenticated `AES-256-GCM` + `scrypt` (`N=32768, r=8, p=1`), random salt/nonce, AAD, auth verified before writing plaintext, SHA-256 manifest, retention floor `>= 1`, pre-backup & pre-restore disk checks.

---

## 3. Recommended Post-Launch Security Actions
1. Immediately change the initial Super Admin password on first login.
2. Confirm `chmod 600 .env` and store a separate offline copy of `BACKUP_PASSPHRASE`.
3. Never expose port `5432` or `3000` in cloud security groups or UFW (only `22` restricted to your IP if possible, `80`, and `443`).
4. Consider placing Cloudflare (free tier) or an independent WAF in front of the domain for DDoS/bot mitigation and edge rate limiting.
5. Periodically review `/admin/audit-logs`, `/admin/users`, and run `npm audit` before rebuilding deployment images.
6. Commission an independent security review / penetration test if the business begins handling sensitive regulated data or high-value payments.
