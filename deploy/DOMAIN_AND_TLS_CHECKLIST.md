# Custom Domain & Production TLS Readiness Checklist

> **Zero Premature Changes:** Do **not** invent a domain name or trigger Let's Encrypt certificate issuance until you own the real domain and DNS points to your server's public IP.
> **CI Isolation:** GitHub Actions uses `.github/Caddyfile.ci` (`tls internal` on ports `8080`/`8443`). Production uses `Caddyfile` (ports `80`/`443`). Never mix the two.

---

## 1. Pre-DNS Configuration Checklist
- [ ] Confirm final production domain (referred to below as `yourdomain.com` — replace with your real domain).
- [ ] Choose canonical host: apex (`https://yourdomain.com`) **recommended** (or `https://www.yourdomain.com`).
- [ ] Create DNS records pointing to your VPS public IP:
  - `A` record: `@` → `<VPS_PUBLIC_IP>`
  - `A` or `CNAME` record: `www` → `<VPS_PUBLIC_IP>` (or `yourdomain.com`)
  - Optional `AAAA` record only if IPv6 is properly routed and allowed in firewall.
- [ ] Verify firewall / security group allows inbound **`80/tcp`** (ACME HTTP-01 challenge + HTTP→HTTPS redirect) and **`443/tcp`** (HTTPS). **Keep `5432` and `3000` blocked externally.**

---

## 2. Application & Caddy Settings
In server `.env` (`chmod 600`):
```env
SITE_DOMAIN="yourdomain.com"
ACME_EMAIL="real-ops-email@yourdomain.com"
APP_URL="https://yourdomain.com"
NODE_ENV="production"
```

- **Optional `www` redirect:** Uncomment the `www.yourdomain.com { redir ... permanent }` block in `Caddyfile` **only after** DNS for both apex and `www` resolves to the server.
- **Admin Panel Canonical Domain:** In `/admin` → **Site Settings → SEO**, update **Canonical Site Domain** to `https://yourdomain.com` (no trailing slash).

---

## 3. Automatic Verification Matrix After DNS Cutover
| Feature | Source of URL / Behavior | Expected Result |
| :--- | :--- | :--- |
| HTTP → HTTPS redirect | Caddy (`Caddyfile`) | `http://yourdomain.com/` → `308`/`301` `https://yourdomain.com/` |
| Let's Encrypt TLS cert | Caddy automatic ACME (`caddy_data` volume) | Valid trusted certificate, auto-renewed before expiry |
| Secure session cookies | `src/lib/auth.ts` (`secure: true` in prod) | `Set-Cookie: cms_session=...; HttpOnly; SameSite=Lax; Secure` |
| `robots.txt` | `src/app/robots.ts` | Disallows `/admin`, `/api/admin`; points `Sitemap:` to `https://yourdomain.com/sitemap.xml` |
| `sitemap.xml` | `src/app/sitemap.ts` | All published URLs use `https://yourdomain.com/...` |
| Open Graph metadata | `src/app/layout.tsx` (`metadataBase`) | Absolute `https://yourdomain.com/...` OG image & canonical base |
| Email acknowledgement & reset links | `src/lib/email.ts` / `forgot-password` | Links point to `https://yourdomain.com` (never `localhost:3000`) |
| `caddy_data` backup persistence | Docker volume `caddy_data` | Preserved across `deploy/rollback.sh` and `app` restarts |

---

## 4. Rollback / Staging Caution
- Before DNS is pointed, keep `SITE_DOMAIN=":80"` in `.env` so Caddy does **not** repeatedly fail Let's Encrypt rate limits (5 failed validations/hour per hostname).
- Once live, verify with:
  ```bash
  curl -I http://yourdomain.com/
  curl -I https://yourdomain.com/
  curl -s https://yourdomain.com/robots.txt
  curl -s https://yourdomain.com/sitemap.xml | head -n 20
  ```
- Confirm `robotsIndex` checkbox is enabled in `/admin` → Site Settings → SEO only when demo content has been replaced and you are ready for search engines to index the site.
