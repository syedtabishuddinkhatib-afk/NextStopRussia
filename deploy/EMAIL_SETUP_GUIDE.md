# Email Delivery & Enquiry Routing Setup Guide (Gmail SMTP)

> **Current Status:** Email delivery is **NOT** live until you privately populate your Gmail SMTP credentials in `.env` on the hosting server and approve live testing. **Never** commit Gmail App Passwords or SMTP credentials to Git, and **never** use your normal Google account password.

---

## 1. Exact Existing Environment Variable Names (`src/lib/email.ts`)

Do **not** invent duplicate variable names. The application reads strictly these server-side environment variables:

| Variable | Purpose | Gmail SMTP Value |
| :--- | :--- | :--- |
| `EMAIL_MODE` | Delivery mode (`log` \| `test` \| `smtp`) | Start with **`test`** (keep `log` if creds blank) |
| `EMAIL_TEST_RECIPIENT` | Safe diversion inbox when `EMAIL_MODE=test` | Your own test inbox address |
| `SMTP_HOST` | Outbound SMTP server hostname | **`smtp.gmail.com`** |
| `SMTP_PORT` | Outbound SMTP port | **`587`** (STARTTLS) |
| `SMTP_SECURE` | Implicit SSL/TLS flag (`true` for 465, `false` for 587 STARTTLS) | **`false`** |
| `SMTP_USER` | SMTP authentication username | Your **full Gmail address** |
| `SMTP_PASS` | SMTP authentication password | Your **16-character Google App Password** (NOT normal password) |
| `SMTP_FROM` | Envelope/header sender (`Display Name <email>`) | **`"NextStopRussia <your-gmail@gmail.com>"`** |

> **Important Sender Rule:** With personal Gmail SMTP, `SMTP_FROM` **must** use the **same authenticated Gmail address** (`SMTP_USER`) unless another sender address has been explicitly verified inside Gmail's *Send mail as* settings.

---

## 2. Creating a Google App Password (Manual Owner Step)

1. Sign in to the Google Account you will use for initial email sending.
2. Enable **2-Step Verification** (Google Account → Security → 2-Step Verification).
3. Go to **Google Account → Security → App passwords** (search "App passwords" if hidden).
4. Create a new app password labeled `NextStopRussia Website`.
5. Copy the generated 16-character password directly into your **private** server `.env` as `SMTP_PASS` (remove spaces or keep quotes; never paste it into code, Git, chat, or screenshots).
6. **File permissions:** On Linux VPS, always protect `.env` with `chmod 600 .env`.

> **Personal Gmail limits:** Personal Gmail accounts are intended for initial low-volume sending (typically up to ~500 emails/day per Google limits, stricter for automated bursts). Before scaling volume or requiring branded `@nextstoprussia.in` sender reputation (SPF/DKIM/DMARC), plan a move to Google Workspace or a transactional SMTP relay.

---

## 3. Delivery Modes (`EMAIL_MODE`)

| `EMAIL_MODE` | Behaviour | Real Customers Emailed? |
| :--- | :--- | :--- |
| `log` *(default if `SMTP_HOST` or `SMTP_FROM` blank)* | Logs **PII-redacted metadata only** (`mode`, `kind`, `referenceCode`, `category`, recipient domain). No email addresses, passwords, or message contents are logged. | **NO** |
| `test` *(recommended for initial deployment)* | Diverts **all** outbound messages (internal notifications, acknowledgements, password resets) exclusively to `EMAIL_TEST_RECIPIENT`, prefixed with `[TEST]` and showing masked intended recipient domains inside a warning banner. Preserves full business routing logic. If `EMAIL_TEST_RECIPIENT` is blank, sending is safely skipped. | **NO** |
| `smtp` *(live production only after approval)* | Sends live emails via `smtp.gmail.com:587` (`STARTTLS`) with **1 transient retry** (500 ms backoff) and 10–15s socket timeouts. | **YES** |

---

## 4. Admin-Configurable Business Notification Matrix

Configure inside **`/admin` → Site Settings → Business-Specific Enquiry Email Routing** (Super Admin only):

- **Central Administrator Copy (`central`):** Optional address receiving a deduplicated copy of enquiries across **all** verticals.
- **Default Fallback (`default`):** Used whenever a specific category field is left blank (falls back further to Contact Primary Email).
- **All Six Business Verticals (11 Routing Keys):**
  1. **Education:** `education` — Education / Study in Russia
  2. **Tourism & Guide Assistance:** `tourism` — Russia Tourism / Custom Trip; `guide_assistance` — Local Guide & Travel Assistance
  3. **Workforce:** `workforce_employer` — Employer Manpower; `workforce_worker` — Worker Opportunity
  4. **Pharmaceutical:** `pharma_consultancy` — Consultancy & Market Entry; `pharma_supply` — Product Supply
  5. **Herbals(Ayurvedic):** `ayurvedic` — Herbals(Ayurvedic)
  6. **Veterinary:** `veterinary` — Veterinary Medicines
  7. **Cross-cutting:** `partnership` — Business Partnerships; `general` — General Enquiry

Malformed email addresses are rejected (HTTP `400`) when saving settings, and `[placeholder]` values are ignored automatically during routing.

---

## 5. Safe Initial Deployment & Testing Procedure

1. Populate `.env` privately on the server (`chmod 600 .env`) with `EMAIL_MODE="test"`, `EMAIL_TEST_RECIPIENT="<your-test-inbox>"`, `SMTP_HOST="smtp.gmail.com"`, `SMTP_PORT="587"`, `SMTP_SECURE="false"`, `SMTP_USER="<your-gmail>"`, `SMTP_PASS="<app-password>"`, and `SMTP_FROM="NextStopRussia <your-gmail>"`.
2. Start/recreate the `app` container (`docker compose up -d --no-build --no-deps app`).
3. Open **`/admin` → Site Settings** and confirm the badge reads: **`Safe Test Mode (diverted to EMAIL_TEST_RECIPIENT)`**.
4. Configure recipients in the Business-Specific Enquiry Email Routing matrix and click **Save All Settings**.
5. Submit one disposable test enquiry per business vertical (Education, Tourism/Guide, Workforce, Pharmaceutical, Herbals(Ayurvedic), Veterinary).
6. Verify inside `EMAIL_TEST_RECIPIENT`:
   - Both internal notification (`[TEST] [NextStopRussia] New ...`) and acknowledgement (`[TEST] Thank you for contacting NextStopRussia ...`) arrive with the expected masked intended routing domains.
   - Brand name, colors, legal entity name, reference code, and canonical URL (`https://nextstoprussia.in` once configured) render properly.
   - `docker compose logs app` contains **no** `SMTP_PASS`, **no** customer email addresses, and **no** enquiry message text.
7. Only after you verify test mode and approve live sending, change `EMAIL_MODE="smtp"` and recreate `app`.

---

## 6. Error Handling & Known Limitations
- **Database persistence comes first:** If Gmail SMTP is unavailable or rate-limited, the enquiry is **already stored** safely in PostgreSQL (`/admin/enquiries`).
- **One transient retry:** `sendMailSafe` retries once after 500 ms, then logs a redacted `[MAIL ERROR]` entry without breaking the visitor's form submission.
- **No persistent retry queue:** Because the stack stays lightweight without Redis/worker services, periodically monitor `[MAIL ERROR]` in `docker compose logs app` and check `/admin/enquiries`.
- **No real email sent during CI:** GitHub Actions leaves `SMTP_HOST=""` and verifies `mail_pii_redacted=PASS` + `bad_route=400` without touching Gmail.
