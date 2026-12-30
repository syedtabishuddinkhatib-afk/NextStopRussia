# GoDaddy DNS Setup Guide — `nextstoprussia.in`

> **Do NOT modify live DNS records yet.** Only apply these records **after** your EC2 instance is running, pre-DNS SSH deployment/health checks pass, and you have allocated and **associated 1 static Elastic IPv4 address** to the instance.
> **Zero Hardcoding:** Do not hardcode `nextstoprussia.in` in application source files. All runtime references come from `.env` (`SITE_DOMAIN`, `APP_URL`, `ACME_EMAIL`) and `https://nextstoprussia.in/admin` → Site Settings → SEO (`Canonical Site Domain`).

---

## 1. Prerequisite — Associate 1 Static Elastic IP First

- An **auto-assigned public IPv4** is fine for initial temporary testing, **but it can change after an EC2 stop/start** (and on replacement/termination). Do **not** point GoDaddy DNS to an auto-assigned IPv4.
- **Before updating GoDaddy DNS**, allocate **1 Elastic IPv4** in `ap-south-1` and **immediately associate it** with your running EC2 instance.
- **Cost & hygiene note:** AWS bills public IPv4 addresses at **`$0.005/hour`** (approx. `$3.60–$3.72/month`, including both associated and unattached Elastic IPs — check AWS Free Plan credit coverage). **Never leave an Elastic IP unattached**; release it immediately if the instance is permanently terminated.

---

## 2. Records to Add or Update in GoDaddy (ONLY When Hosting Server & Elastic IP Are Ready)

Sign in to **GoDaddy → My Products → Domains → `nextstoprussia.in` → Manage DNS**.

| Type | Name / Host | Value / Points To | TTL | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **`A`** | **`@`** | **`<ASSOCIATED_ELASTIC_IP>`** *(replace with your real static Elastic IPv4)* | Default (600s / 1 Hour) | Points `https://nextstoprussia.in` to your server |
| **`CNAME`** | **`www`** | **`@`** | Default (600s / 1 Hour) | Points `www.nextstoprussia.in` to the root domain |

*(Do **not** invent a placeholder IP or point `@` to an auto-assigned/temporary IPv4 that can change after stop/start.)*

---

## 3. CRITICAL — Records You MUST NOT Modify

> **WARNING:** Do **NOT** edit, delete, or overwrite any of the following existing GoDaddy records unless an email/DNS specialist explicitly instructs you to:
> - **`MX` records** (controls incoming email delivery)
> - **`TXT` records** (includes domain verification records)
> - **`SPF` records** (`v=spf1 ...`)
> - **`DKIM` records** (`*_domainkey` TXT/CNAME records)
> - **`DMARC` records** (`_dmarc` TXT record)
> - **Nameservers (`NS`)** (keep GoDaddy's existing nameservers unchanged)

Also remove any conflicting parked/forwarding `A` record for `@` or duplicate `www` `A` record **only** when replacing it with the two records above (GoDaddy forwarding conflicts with HTTPS / Let's Encrypt).

---

## 4. Server `.env`, HTTPS Provisioning & First Admin Login Sequence

### Before DNS Points to the Elastic IP (SSH-Only Deployment & Health Checks)
Keep `SITE_DOMAIN` on HTTP port `:80` so Caddy does **not** hit Let's Encrypt failed-validation rate limits (5 failures/hour/hostname). Run deployment, one-time `seed.cjs`, and `./deploy/health-monitor.sh` over **SSH only** — **do NOT log into `/admin` over HTTP**.
```env
SITE_DOMAIN=":80"
ACME_EMAIL="<your-real-ops-email>"
APP_URL="https://nextstoprussia.in"
NODE_ENV="production"
```

### Only After DNS Resolves to Your Associated Elastic IP
1. Confirm `nslookup nextstoprussia.in` and `nslookup www.nextstoprussia.in` both resolve to your associated Elastic IP.
2. Ensure firewall / security group allows inbound **`80/tcp`** and **`443/tcp`** (keep `5432` and `3000` closed externally!).
3. Update `.env`:
   ```env
   SITE_DOMAIN="nextstoprussia.in"
   ACME_EMAIL="<your-real-ops-email>"
   APP_URL="https://nextstoprussia.in"
   NODE_ENV="production"
   ```
4. **Optional `www` → apex HTTPS redirect:** Once both `@` and `www` resolve to the server, uncomment the `www.{$SITE_DOMAIN}` block in [Caddyfile](../Caddyfile):
   ```caddyfile
   www.{$SITE_DOMAIN} {
   	redir https://{$SITE_DOMAIN}{uri} permanent
   }
   ```
5. Recreate Caddy (`docker compose up -d --no-build --no-deps caddy`) so Let's Encrypt automatically provisions TLS certificates (stored persistently in the `caddy_data` volume).
6. **Verify HTTPS BEFORE entering any credentials** (run Section 5 checks below and open `https://nextstoprussia.in/` in a browser confirming a valid padlock with no TLS warnings).
7. **Only after HTTPS is verified**, sign into **`https://nextstoprussia.in/admin`**:
   - **Immediately change the initial Super Admin password.**
   - In **Site Settings → SEO**, set **Canonical Site Domain** to:
     ```
     https://nextstoprussia.in
     ```
     *(no trailing slash)* and click **Save All Settings**. This automatically updates `sitemap.xml`, `robots.txt`, Open Graph `metadataBase`, and email acknowledgement links.
   - Configure email routing settings (`default` + `contact.email` = your chosen Gmail inbox; keep `EMAIL_MODE="test"` until approved for live sending).

---

## 5. Verification Commands (After DNS Propagation)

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
