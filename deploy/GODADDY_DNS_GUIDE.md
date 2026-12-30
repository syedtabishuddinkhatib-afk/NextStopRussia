# GoDaddy DNS Setup Guide — `nextstoprussia.in`

> **Do NOT modify live DNS records yet.** Only apply these records **after** your hosting server exists and you have its verified **static public IPv4 address**.
> **Zero Hardcoding:** Do not hardcode `nextstoprussia.in` in application source files. All runtime references come from `.env` (`SITE_DOMAIN`, `APP_URL`, `ACME_EMAIL`) and `/admin` → Site Settings → SEO (`Canonical Site Domain`).

---

## 1. Records to Add or Update in GoDaddy (ONLY When Hosting Server Is Ready)

Sign in to **GoDaddy → My Products → Domains → `nextstoprussia.in` → Manage DNS**.

| Type | Name / Host | Value / Points To | TTL | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **`A`** | **`@`** | **`<FUTURE_HOSTING_STATIC_PUBLIC_IP>`** *(replace with your real IPv4)* | Default (600s / 1 Hour) | Points `https://nextstoprussia.in` to your server |
| **`CNAME`** | **`www`** | **`@`** | Default (600s / 1 Hour) | Points `www.nextstoprussia.in` to the root domain |

*(Do **not** invent a placeholder IP or point `@` to a dynamic/temporary IP that changes on reboot.)*

---

## 2. CRITICAL — Records You MUST NOT Modify

> **WARNING:** Do **NOT** edit, delete, or overwrite any of the following existing GoDaddy records unless an email/DNS specialist explicitly instructs you to:
> - **`MX` records** (controls incoming email delivery)
> - **`TXT` records** (includes domain verification records)
> - **`SPF` records** (`v=spf1 ...`)
> - **`DKIM` records** (`*_domainkey` TXT/CNAME records)
> - **`DMARC` records** (`_dmarc` TXT record)
> - **Nameservers (`NS`)** (keep GoDaddy's existing nameservers unchanged)

Also remove any conflicting parked/forwarding `A` record for `@` or duplicate `www` `A` record **only** when replacing it with the two records above (GoDaddy forwarding conflicts with HTTPS / Let's Encrypt).

---

## 3. Server `.env` & Admin Canonical URL Settings

### Before DNS Points to the Server (Staging / Pre-Cutover)
Keep `SITE_DOMAIN` on HTTP port `:80` so Caddy does **not** hit Let's Encrypt failed-validation rate limits (5 failures/hour/hostname):
```env
SITE_DOMAIN=":80"
ACME_EMAIL="<your-real-ops-email>"
APP_URL="https://nextstoprussia.in"
NODE_ENV="production"
```

### Only After DNS Resolves to Your Server's Static Public IP
1. Ensure firewall / security group allows inbound **`80/tcp`** and **`443/tcp`** (keep `5432` and `3000` closed externally!).
2. Update `.env`:
   ```env
   SITE_DOMAIN="nextstoprussia.in"
   ACME_EMAIL="<your-real-ops-email>"
   APP_URL="https://nextstoprussia.in"
   NODE_ENV="production"
   ```
3. **Optional `www` → apex HTTPS redirect:** Once both `@` and `www` resolve to the server, uncomment the `www.{$SITE_DOMAIN}` block in [Caddyfile](../Caddyfile):
   ```caddyfile
   www.{$SITE_DOMAIN} {
   	redir https://{$SITE_DOMAIN}{uri} permanent
   }
   ```
4. Recreate Caddy (`docker compose up -d --no-build --no-deps caddy`) so Let's Encrypt automatically provisions TLS certificates (stored persistently in the `caddy_data` volume).
5. In **`/admin` → Site Settings → SEO**, set **Canonical Site Domain** to:
   ```
   https://nextstoprussia.in
   ```
   *(no trailing slash)* and click **Save All Settings**. This automatically updates `sitemap.xml`, `robots.txt`, Open Graph `metadataBase`, and email acknowledgement links.

---

## 4. Verification Commands (After DNS Propagation)

```bash
# Confirm DNS points to your real hosting static public IP
nslookup nextstoprussia.in
nslookup www.nextstoprussia.in

# Confirm HTTPS, redirect, and SEO endpoints
curl -I http://nextstoprussia.in/
curl -I https://nextstoprussia.in/
curl -I https://www.nextstoprussia.in/
curl -s https://nextstoprussia.in/robots.txt
curl -s https://nextstoprussia.in/sitemap.xml | head -n 20
```

> **Note:** Until DNS points to a real server and TLS is live, **no** Let's Encrypt certificate should be requested. GitHub Actions CI keeps its own isolated `.github/Caddyfile.ci` (`tls internal` on `8080`/`8443`).
