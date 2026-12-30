# Custom Domain & Production TLS Readiness Checklist

> **Zero Premature Changes:** Do **not** invent a domain name or trigger Let's Encrypt certificate issuance until you own the real domain and DNS points to your server's public IP.
> **CI Isolation:** GitHub Actions uses `.github/Caddyfile.ci` (`tls internal` on ports `8080`/`8443`). Production uses `Caddyfile` (ports `80`/`443`). Never mix the two.

---

## 1. Pre-DNS Configuration Checklist
- **Planned production domain:** `nextstoprussia.in` (GoDaddy — see [GODADDY_DNS_GUIDE.md](GODADDY_DNS_GUIDE.md)).
- [ ] Keep canonical host configurable via `.env` (`SITE_DOMAIN`, `APP_URL`) and `/admin/settings`. Do **not** hardcode `nextstoprussia.in` in application source code.
- [ ] Choose canonical host: apex (`https://nextstoprussia.in`) **recommended** (optional `www.{$SITE_DOMAIN}` redirect in `Caddyfile`).
- [ ] **Static IP prerequisite:** Auto-assigned public IPv4 is suitable for temporary pre-DNS testing only (it **can change after stop/start**). Allocate and associate **1 Elastic IP** before GoDaddy DNS cutover (`$0.005/hr` public IPv4 charge; **never** leave an Elastic IP unattached).
- [ ] Only **after** the EC2 server exists with its **associated Elastic IP**, configure GoDaddy DNS (`A` `@` → `<ASSOCIATED_ELASTIC_IP>`, `CNAME` `www` → `@`). **Do NOT modify `MX`, `TXT`, `SPF`, `DKIM`, `DMARC`, or nameservers.**
- [ ] Verify Security Group & UFW allow inbound **`80/tcp`** (ACME HTTP-01 challenge + HTTP→HTTPS redirect) and **`443/tcp`** (HTTPS). **Keep `5432` and `3000` blocked externally.**

---

## 2. Application & Caddy Settings
In server `.env` (`chmod 600`):
```env
SITE_DOMAIN="nextstoprussia.in"
ACME_EMAIL="<your-real-ops-email>"
APP_URL="https://nextstoprussia.in"
NODE_ENV="production"
```

- **Optional `www` redirect:** Uncomment the `www.{$SITE_DOMAIN} { redir https://{$SITE_DOMAIN}{uri} permanent }` block in `Caddyfile` **only after** DNS for both apex and `www` resolves to the server.
- **HTTPS gate before Admin login:** Do **not** log into `/admin` over HTTP (`:80`). Only **after** Caddy successfully provisions TLS and HTTPS is verified in Section 3, sign into **`https://nextstoprussia.in/admin`**, immediately change the initial Super Admin password, set **Canonical Site Domain** to `https://nextstoprussia.in` (no trailing slash), and configure email routing.

---

## 3. Automatic Verification Matrix After DNS Cutover
| Feature | Source of URL / Behavior | Expected Result |
| :--- | :--- | :--- |
| HTTP → HTTPS redirect | Caddy (`Caddyfile`) | `http://nextstoprussia.in/` → `308`/`301` `https://nextstoprussia.in/` |
| Let's Encrypt TLS cert | Caddy automatic ACME (`caddy_data` volume) | Valid trusted certificate, auto-renewed before expiry |
| Secure session cookies | `src/lib/auth.ts` (`secure: true` in prod) | `Set-Cookie: cms_session=...; HttpOnly; SameSite=Lax; Secure` |
| `robots.txt` | `src/app/robots.ts` | Disallows `/admin`, `/api/admin`; points `Sitemap:` to `https://nextstoprussia.in/sitemap.xml` |
| `sitemap.xml` | `src/app/sitemap.ts` | All published URLs use `https://nextstoprussia.in/...` |
| Open Graph metadata | `src/app/layout.tsx` (`metadataBase`) | Absolute `https://nextstoprussia.in/...` OG image & canonical base |
| Email acknowledgement & reset links | `src/lib/email.ts` / `forgot-password` | Links point to `https://nextstoprussia.in` (never `localhost:3000`) |
| `caddy_data` backup persistence | Docker volume `caddy_data` | Preserved across `deploy/rollback.sh` and `app` restarts |

---

## 4. Rollback / Staging Caution
- Before DNS is pointed, keep `SITE_DOMAIN=":80"` in `.env` so Caddy does **not** repeatedly fail Let's Encrypt rate limits (5 failed validations/hour per hostname).
- Once live, verify with:
  ```bash
  curl -I http://nextstoprussia.in/
  curl -I https://nextstoprussia.in/
  curl -s https://nextstoprussia.in/robots.txt
  curl -s https://nextstoprussia.in/sitemap.xml | head -n 20
  ```
- Confirm `robotsIndex` checkbox is enabled in `/admin` → Site Settings → SEO only when demo content has been replaced and you are ready for search engines to index the site.
