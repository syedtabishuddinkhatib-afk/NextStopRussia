# Email Delivery & Enquiry Routing Setup Guide

> **Current Status:** Email delivery is **NOT** live until a real SMTP / transactional email provider is configured in `.env` and tested in `EMAIL_MODE=test` and `EMAIL_MODE=smtp`. Never commit SMTP credentials or API keys to Git.

---

## 1. Delivery Modes (`EMAIL_MODE` in `.env`)

| `EMAIL_MODE` | Behaviour | Customer Emails Sent? |
| :--- | :--- | :--- |
| `log` *(default if `SMTP_HOST` empty)* | Logs **PII-redacted metadata only** (`mode`, `kind`, `referenceCode`, `category`, recipient domain). No customer email address or message body written to logs. | **NO** |
| `test` *(requires `SMTP_HOST`, `SMTP_FROM`, `EMAIL_TEST_RECIPIENT`)* | Diverts **every** outgoing message (internal notifications, acknowledgements, password resets) solely to `EMAIL_TEST_RECIPIENT`, prefixed with `[TEST]`. | **NO** |
| `smtp` *(requires `SMTP_HOST`, `SMTP_FROM`, auth)* | Live production delivery with **1 transient retry** (500 ms backoff) and 10–15s socket timeouts. | **YES** |

---

## 2. Server-Side Environment Variables (`.env`, `chmod 600`)

```env
EMAIL_MODE="test"
EMAIL_TEST_RECIPIENT="<your-own-test-inbox>"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"          # "true" for port 465 SSL, "false" for port 587 STARTTLS
SMTP_USER="<your-full-gmail-address>"
SMTP_PASS="<16-char-google-app-password>"  # NOT your normal Google password!
SMTP_FROM="NextStopRussia <<your-full-gmail-address>>"
```

Compatible providers (standard SMTP, zero vendor lock-in):
- Existing business mailbox SMTP (Zoho Mail, Google Workspace, Fastmail, etc.)
- Transactional SMTP relay (Brevo, Postmark, Mailgun, Resend SMTP, SendGrid SMTP, etc.) — check free-tier limits before choosing.

> **Cost note:** Do **not** enable AWS SES production access or paid add-ons under the strict zero-cost AWS requirement unless you explicitly approve it.

---

## 3. Admin-Configurable Business Notification Matrix

Configure inside **`/admin` → Site Settings → Business-Specific Enquiry Email Routing** (Super Admin only):

- **Central Administrator Copy (`central`):** Optional address receiving a deduplicated copy of enquiries across **all** verticals.
- **Default Fallback (`default`):** Used when a specific category field is left blank (falls back further to Contact Primary Email).
- **Per-Category Recipients:**
  1. `education` — Education / Study in Russia
  2. `tourism` — Russia Tourism / Custom Trip
  3. `guide_assistance` — Local Guide & Travel Assistance
  4. `workforce_employer` — Workforce / Manpower (Employer)
  5. `workforce_worker` — Workforce Opportunity (Worker)
  6. `pharma_consultancy` — Pharmaceutical Consultancy
  7. `pharma_supply` — Pharmaceutical Product Supply
  8. `ayurvedic` — Herbals(Ayurvedic)
  9. `veterinary` — Veterinary Medicines
  10. `partnership` — Business Partnerships
  11. `general` — General Enquiry

Validation rejects malformed email addresses when saving settings, and `[placeholder]` strings are ignored automatically during routing.

---

## 4. Safe Testing Procedure (Before Going Live)

1. Set `EMAIL_MODE="test"` and `EMAIL_TEST_RECIPIENT="<your-test-inbox>"` in `.env`, plus Gmail SMTP credentials (App Password only).
2. Recreate the `app` container (`docker compose up -d --no-build --no-deps app`).
3. Confirm **`/admin` → Site Settings** shows badge: **`Safe Test Mode (diverted to EMAIL_TEST_RECIPIENT)`**.
4. Submit one test enquiry per business vertical using a disposable test email address.
5. Verify in `EMAIL_TEST_RECIPIENT`:
   - Both internal notification (`[TEST] [Brand] New ...`) and acknowledgement (`[TEST] Thank you for contacting ...`) arrive.
   - Brand name, primary color, legal company name, reference code, and canonical website link (`https://nextstoprussia.in` once configured) render accurately.
   - No customer message leaks into `docker compose logs app`.
6. When later migrating from personal Gmail to a branded `@nextstoprussia.in` sender, configure **SPF**, **DKIM**, and **DMARC** records for `nextstoprussia.in` with your email provider.
7. Only after testing succeeds, change `EMAIL_MODE="smtp"` and recreate `app`.

---

## 5. Error Handling & Known Limitations
- **Database persistence comes first:** If SMTP fails or times out, the enquiry is **already safely stored** in PostgreSQL and visible in `/admin/enquiries`.
- **Single transient retry:** `sendMailSafe` retries once after 500 ms on SMTP errors, then logs a redacted `[MAIL ERROR]` entry without crashing the visitor's form submission.
- **No persistent dead-letter queue:** Because this architecture stays lightweight without Redis/worker services, review `/admin/enquiries` regularly and monitor `[MAIL ERROR]` in `docker compose logs app`.
