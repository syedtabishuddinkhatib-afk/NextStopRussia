# Multi-Vertical Corporate Website & White-Label Dynamic CMS

A complete, production-ready corporate website and database-driven Content Management System (CMS) designed for connecting India, Russia, and international markets across **six business verticals**:

1. **Study in Russia** — International education consultancy, dynamic university directory, courses, admission guidance, FAQs, and student enquiries.
2. **Travel & Tourism in Russia** — Moscow, Saint Petersburg, combined & custom tour packages, destination guides, daily itineraries, inclusions/exclusions, and **Customise Your Russia Trip** enquiries.
3. **Workforce Solutions** — Contractual construction manpower supply from India to Russia, dynamic worker categories, responsible recruitment info, and **separate Employer vs Worker enquiry pathways**.
4. **Pharmaceutical Business** — Clearly separated (A) Market Entry Consultancy services and (B) searchable B2B Pharmaceutical Product Catalogue (no online sales or prescriptions).
5. **Ayurvedic Products** — Dedicated Indian Ayurvedic product portfolio, categories, sourcing/packaging metadata, and B2B distribution enquiries.
6. **Veterinary Medicines** — Strictly separated veterinary pharmaceutical catalogue and trade enquiries.

### Key Architectural Highlights

- **White-Label Dynamic Branding (`/admin/branding`)**: Public brand name, legal company name, short name/monogram, tagline, description, primary/light/dark/mobile logos, favicon, OG image, colour palette, and typography are all stored in the database and injected dynamically into header, homepage, footer, metadata, emails, and Admin Panel — with **live preview** and **confirmation before publish**. Changing the brand name never breaks URLs, catalogues, enquiries, or admin accounts.
- **No Hardcoded Brand References**: Zero occurrences of any specific brand name inside `src/` templates, components, titles, or email builders. The initial display name is supplied exclusively when seeding an empty database via `INITIAL_BRAND_NAME`.
- **Section-Based Page Builder (`/admin/pages`)**: Create custom pages, edit Homepage, About Us, and Legal draft pages with 19 reusable section templates, reorder up/down, hide/show, edit SEO metadata, preview live, and publish instantly without restarts.
- **Smart Dynamic Enquiry System (`/contact` & `/admin/enquiries`)**: Category-specific fields, honeypot spam protection, rate limiting, duplicate suppression, privacy consent, database storage, vertical-specific email routing, automated visitor acknowledgement emails, internal notes, staff assignment, follow-up dates, status workflows, and CSV export (with formula-injection escaping).
- **Central Media Library (`/admin/media`)**: Validates file types & magic bytes, automatically converts uploaded images to lightweight WebP using `sharp`, supports approved PDF documents, stores outside executable source paths (`storage/uploads/`), and serves safely with `X-Content-Type-Options: nosniff` and sandbox CSP headers.
- **Security & RBAC**: Node built-in `scrypt` password hashing with per-user salts, database-backed HttpOnly session cookies, forced first-login password change, expiring token-based password reset, SameSite/Origin CSRF checks, HTTP security headers (`next.config.ts`), audit logging, and configurable roles (`Super Admin`, `Content Manager`, `Enquiry Manager`).
- **SEO & Performance**: Dynamic SSR metadata, canonical URLs, Open Graph metadata, dynamic `sitemap.xml` and `robots.txt`, lazy-loaded WebP images, database indexes, and minimal client JS bundles.
- **Multilingual-Ready Architecture**: English active by default with language switcher supporting Russian (`ru`) and Hindi (`hi`) cookies and translation JSON fields across CMS tables (manual approval only; no auto-translation of medical/legal content).

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 + dynamic CSS brand custom properties
- **Database & ORM**: Prisma ORM v6
  - Local development: SQLite (`prisma/schema.prisma`) for instant zero-config setup
  - Production: PostgreSQL (`prisma/schema.postgresql.prisma` + `docker-compose.yml`)
- **Validation**: Zod
- **Media Optimization**: Sharp (WebP conversion)
- **Email**: Nodemailer (server-side SMTP env vars; safe console-log mode when unconfigured)

---

## Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and adjust values
cp .env.example .env

# 3. Generate Prisma client & push database schema
npx prisma generate
npx prisma db push

# 4. Seed roles, initial Super Admin, dynamic branding & clearly marked demo content
npm run db:seed

# 5. Start development server
npm run dev
```

Visit:
- **Public Website**: `http://localhost:3000`
- **Admin Panel**: `http://localhost:3000/admin`

### Initial Administrator Bootstrap

Configured solely via `.env` (`INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_PASSWORD`) and executed once by `prisma/seed.ts`.

On **first login**, the administrator is automatically redirected to `/admin/change-password` and cannot access the dashboard until setting a strong new password (min 10 chars, uppercase, lowercase, number).

> **Important**: Delete or replace all `[Demo]` / `[placeholder]` entries from the Admin Panel before launching publicly, and have legal counsel review `/privacy-policy`, `/terms-and-conditions`, and `/cookies-policy`.

---

## Production Deployment (PostgreSQL + Docker)

1. Copy `.env.example` to `.env` and fill in strong production values (`SESSION_SECRET`, `POSTGRES_PASSWORD`, `APP_URL`, `SMTP_*`, `INITIAL_ADMIN_*`).
2. Start PostgreSQL and the app:
   ```bash
   docker compose up -d --build
   ```
3. Run the initial seed inside the running app container (first time only):
   ```bash
   docker compose exec app npm run db:seed
   ```
4. Place a reverse proxy (Nginx / Caddy / Cloudflare) with HTTPS in front of port `3000`.

### Manual Node.js + PostgreSQL Deployment

```bash
cp prisma/schema.postgresql.prisma prisma/schema.prisma
npx prisma generate
npx prisma db push
npm run db:seed
npm run build
npm run start
```

---

## Backup & Restore

### PostgreSQL
```bash
# Backup database
pg_dump "$DATABASE_URL" > backup-$(date +%F).sql

# Restore database
psql "$DATABASE_URL" < backup-2026-12-29.sql
```

### SQLite (Local / Single-Node)
```bash
# Backup (copy while idle or via sqlite3 .backup)
cp prisma/dev.db backups/dev-$(date +%F).db
```

### Uploaded Media
Back up the `UPLOAD_DIR` volume (`./storage/uploads` or the Docker `uploads` volume) alongside your database snapshots.

---

## Known Limitations & Future Improvements

- **Translation Management UI**: Database columns (`translationsJson`) and header language switching (`en` / `ru` / `hi`) are in place; rich per-field translation tabs inside every Admin modal can be expanded in a future phase as Russian/Hindi copy is professionally translated.
- **Object Storage Adapter**: Local filesystem storage with WebP optimization is active; migrating to S3/R2/GCS can be done by swapping the file write/read logic inside `src/app/api/admin/media/route.ts` and `src/app/uploads/[filename]/route.ts`.
- **CAPTCHA Provider**: Honeypot, rate limiting, Origin CSRF checks, and duplicate suppression are enabled out of the box; adding Cloudflare Turnstile or hCaptcha is recommended if high public bot traffic occurs.
- **Distributed Rate Limiting**: The built-in sliding-window limiter runs in-memory (ideal for a modest single server); if scaling to multiple app instances, replace with Redis.
- **Multi-User Legal Drafts & Revisions**: Branding supports draft preview + publish versioning; extending full revision history snapshots to Pages/Products can be added in future releases.
