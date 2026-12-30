# AWS EC2 Deployment Runbook — `t3.small` (`ap-south-1` Mumbai)

> **Preparation Only:** Nothing in this repository creates AWS resources, modifies AWS credentials, upgrades your Free Plan, edits GoDaddy DNS, or deploys automatically. Execute each step manually only when you are ready.

---

## 1. Selected AWS EC2 Specification (No Paid Add-Ons)

| Setting | Selected Value | Notes |
| :--- | :--- | :--- |
| **Account Plan** | **AWS Free Plan** (credits `>= $100`) | Do **not** upgrade to Paid Plan. Set an AWS Budget alert (`$1` / `$10` / `$50`). |
| **Region** | **`ap-south-1` (Asia Pacific — Mumbai)** | Lowest latency for India; verify availability in your console. |
| **AMI / OS** | **Ubuntu Server 24.04 LTS (HVM), SSD, 64-bit (x86)** | Compatible with `deploy/bootstrap-vps.sh` (Ubuntu 22.04 LTS also supported). |
| **Architecture** | **`linux/amd64` (`x86_64`)** | Matches our GitHub Actions image artifact directly. |
| **Instance Type** | **`t3.small`** (`2 vCPU`, `2 GiB RAM`) | Comfortable headroom over our `676 MiB` steady-state Docker caps. |
| **CPU Credit Mode** | **Standard** *(NOT Unlimited!)* | Avoids unexpected T3 Unlimited burst charges! |
| **Storage** | **1× `30 GB gp3` EBS root volume, Encrypted (`aws/ebs`)** | Check **"Delete on termination"** carefully (remember off-server backups!). |
| **Public IPv4** | **Stage 1 (Temp testing): Auto-assign public IPv4**<br>**Stage 2 (Before DNS cutover): 1 associated Elastic IP** | Auto-assigned public IPv4 is acceptable for initial temporary testing, **but can change after stop/start**. **Allocate and associate exactly 1 Elastic IP before GoDaddy DNS cutover.** Public IPv4 carries an hourly charge (**`$0.005/hr`** ≈ `$3.60–$3.72/month` for **both** in-use public IPv4/Elastic IPs and unattached Elastic IPs — check AWS Free Plan credit coverage). **Never** leave an Elastic IP unattached. |
| **IAM Role / AWS Keys** | **None required in app or GitHub** | Zero AWS access keys stored on the server, in `.env`, or in GitHub. |
| **Excluded Services** | **NO RDS, NO NAT Gateway, NO ALB/NLB, NO EFS, NO ECR, NO Route 53** | PostgreSQL stays inside Docker Compose; images travel via `scp`. |

---

## 2. Security Group Rules (Exact Minimum Inbound)

Create a new Security Group named e.g. `nextstoprussia-web-sg`:

| Direction | Type | Protocol / Port | Source | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Inbound | SSH | TCP **`22`** | **`<YOUR_CURRENT_PUBLIC_IP>/32`** *(My IP)* | Admin SSH & SCP only |
| Inbound | HTTP | TCP **`80`** | `0.0.0.0/0` (and `::/0` if IPv6) | ACME challenge + HTTPS redirect |
| Inbound | HTTPS | TCP **`443`** | `0.0.0.0/0` (and `::/0` if IPv6) | Public web traffic |
| Outbound | All traffic | All | `0.0.0.0/0` | Apt updates, Let's Encrypt, Gmail SMTP `:587` |

> **CRITICAL:** Ports **`3000`** (Next.js) and **`5432`** (PostgreSQL) must **NEVER** appear in the Security Group or UFW firewall.

---

## 3. Public IPv4 & Elastic IP Strategy (Zero Unattached IPs)

> **Important:** Do **not** allocate or attach any AWS IP addresses until you are ready to launch the instance.

1. **Initial temporary testing (pre-DNS):**
   - Launching with **Auto-assign public IP: Enable** is fine for temporary SSH/SCP setup, Docker deployment, one-time seeding, and SSH health checks.
   - **Limitation:** An auto-assigned public IPv4 is **ephemeral** — it **can change after stopping and starting** the EC2 instance (and will change if replaced/terminated). **Never** point GoDaddy production DNS to an auto-assigned IPv4.
2. **Required before GoDaddy DNS cutover (static IP):**
   - In **EC2 → Network & Security → Elastic IPs**, allocate **1** Elastic IPv4 address in `ap-south-1` and **immediately associate it** with your running `t3.small` instance (this replaces the temporary auto-assigned IPv4).
   - After association, update your local SSH/SCP target IP to the new Elastic IP and confirm `ssh` access still works.
   - Point GoDaddy's `A` record (`@`) **only** to this associated Elastic IP.
3. **Public IPv4 cost awareness (`$0.005/hr`):**
   - AWS charges **`$0.005/hour`** per public IPv4 address (approx. `$3.60/month` for 720 hrs, `$3.72/month` for 744 hrs) — including in-use public IPv4 addresses, associated Elastic IPs, and unattached Elastic IPs. Verify coverage against your AWS Free Plan credits in Billing & Cost Management.
   - **Never leave an Elastic IP unattached.** If you ever terminate the instance permanently, disassociate and **release** the Elastic IP immediately to avoid ongoing idle charges.

---

## 4. EC2 Key Pair & SSH Procedure (Windows PowerShell)

1. During EC2 launch, create a new **`ed25519`** `.pem` key pair (e.g., `nextstoprussia-ec2.pem`) and store it safely outside any Git repository (e.g., `C:\Users\<You>\.ssh\nextstoprussia-ec2.pem`).
2. Restrict file permissions on Windows (required by OpenSSH):
   ```powershell
   icacls "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem" /inheritance:r /grant:r "${env:USERNAME}:R"
   ```
3. Connect to the instance:
   ```powershell
   ssh -i "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem" ubuntu@<EC2_PUBLIC_IP>
   ```

---

## 5. Bootstrap Fresh Ubuntu Server (Swap + Docker + Node.js + UFW)

On the EC2 server:
```bash
mkdir -p ~/nextstoprussia/deploy/artifacts ~/nextstoprussia/backups
chmod 700 ~/nextstoprussia/backups
```

Upload project config files from Windows PowerShell:
```powershell
scp -i "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem" `
  docker-compose.yml Caddyfile .env.production.example `
  ubuntu@<EC2_PUBLIC_IP>:~/nextstoprussia/
scp -i "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem" -r `
  deploy `
  ubuntu@<EC2_PUBLIC_IP>:~/nextstoprussia/
```

Run the bootstrap script (creates **2 GB swap**, installs Docker Engine + Compose plugin, installs **Node.js** needed by `deploy/crypto-backup.mjs`, enables UFW `22`/`80`/`443`):
```bash
cd ~/nextstoprussia
chmod +x deploy/*.sh
./deploy/bootstrap-vps.sh
# Log out and SSH back in so `docker` group applies
exit
```

---

## 6. Build, Download & Transfer AMD64 Image Artifact (Zero Compiling on EC2!)

1. On GitHub → **Actions** → **AWS AMD64 Image Artifact** → **Run workflow** (`target_ref: main`, `image_tag: prod`).
2. Wait for green completion (builds `linux/amd64`, scans `/app` for secrets, verifies Prisma/Sharp/migrations, runs full disposable Compose check, exports `.tar.gz` + `.sha256`, **3-day retention**).
3. Download the artifact zip to Windows and extract both `nextstoprussia-app-...-amd64.tar.gz` and `.sha256`.
4. Transfer to EC2 using SCP:
   ```powershell
   scp -i "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem" `
     nextstoprussia-app-*-amd64.tar.gz nextstoprussia-app-*-amd64.tar.gz.sha256 `
     ubuntu@<EC2_PUBLIC_IP>:~/nextstoprussia/deploy/artifacts/
   ```

---

## 7. Configure Private `.env` (Never Commit!)

On EC2:
```bash
cd ~/nextstoprussia
cp .env.production.example .env
chmod 600 .env
nano .env
```

Generate strong secrets directly on EC2:
```bash
openssl rand -hex 32          # for SESSION_SECRET
openssl rand -base64 24       # for POSTGRES_PASSWORD & BACKUP_PASSPHRASE (store passphrase copy in password manager!)
```

Set conservative **30 GB** & **pre-DNS** values:
- `SITE_DOMAIN=":80"` *(do **NOT** change to `nextstoprussia.in` until GoDaddy DNS resolves to this EC2 IP!)*
- `APP_URL="https://nextstoprussia.in"`
- `ACME_EMAIL="<your-real-ops-email>"`
- `MAX_UPLOADS_STORAGE_MB="2048"` (~2 GB cap)
- `MAX_ATTACHMENTS_STORAGE_MB="512"` (~512 MB cap)
- `KEEP_BACKUPS="2"` (max 2 local encrypted backup sets + regular Windows off-server pulls)
- `EMAIL_MODE="test"` (initial Gmail SMTP testing only; never use normal Google password — App Password only!)

---

## 8. Deploy, Seed & Run SSH Health Checks (Pre-DNS — No Admin Login Yet)

All pre-DNS verification runs over **SSH only**:

```bash
cd ~/nextstoprussia
./deploy/deploy-on-ec2.sh deploy/artifacts/nextstoprussia-app-*-amd64.tar.gz

# First-time empty DB setup ONLY (do NOT re-run after deleting demo content!):
docker compose exec app node /app/prisma/seed.cjs

# Run health, memory, swap, disk, PG, backup, and latency checks over SSH:
./deploy/health-monitor.sh

# Optional local HTTP check from inside the server (no credentials, no /admin login):
curl -I http://127.0.0.1/
```

After verifying the stack is healthy via SSH, remove the uploaded `.tar.gz` archive to keep disk clean:
```bash
rm -f ~/nextstoprussia/deploy/artifacts/nextstoprussia-app-*-amd64.tar.gz
```

> **SECURITY RULE — Do NOT log into `/admin` over HTTP:**
> Do **not** enter the Super Admin email, initial password, or any credentials while `SITE_DOMAIN=":80"` or on plain `http://<IP>/admin`. Credentials sent over HTTP are unencrypted (and production `NODE_ENV="production"` session cookies set `Secure`, so browser authentication requires HTTPS). Complete **Section 10 (Elastic IP → GoDaddy DNS → Caddy HTTPS)** and **verify HTTPS** first before signing into `/admin`.

---

## 9. Conservative `30 GB gp3` Storage Calculation

| Component | Realistic Active | Worst-Case Capped |
| :--- | :--- | :--- |
| Ubuntu 24.04 LTS + apt/security updates | `3.2 GB` | `3.8 GB` |
| Docker Engine + containerd | `0.9 GB` | `1.1 GB` |
| Swap file (`/swapfile`) | `2.0 GB` | `2.0 GB` |
| Current images (`app` `0.61` + `postgres` `0.27` + `caddy` `0.05`) | `0.93 GB` | `0.93 GB` |
| Previous rollback image (`nextstoprussia-app:previous`) | `0.61 GB` | `0.61 GB` |
| Docker JSON logs (`3 × 10 MB × 3` + journal) | `0.15 GB` | `0.25 GB` |
| Live PostgreSQL data + WAL (`max_wal_size=256MB`) | `0.2–0.6 GB` | `1.0 GB` |
| Live media uploads (`MAX_UPLOADS_STORAGE_MB=2048`) | `0.2–1.0 GB` | **`2.0 GB`** |
| Live customer attachments (`MAX_ATTACHMENTS_STORAGE_MB=512`) | `0.05–0.2 GB` | **`0.5 GB`** |
| **2 local encrypted backups (`KEEP_BACKUPS=2`)** | `~0.6–1.6 GB` | **`~5.0–7.0 GB`** |
| Temporary encryption / restore / `.tar.gz` image staging | `~0.3–0.6 GB` | **`~2.5–3.5 GB`** |
| **Total** | **`~9.1–12.4 GB` / `30 GB`** | **`~19.7–22.7 GB` / `30 GB`** |
| **Free Headroom** | **`~17.6–20.9 GB` free** | **`~7.3–10.3 GB` free** |

- **Volume protection:** `deploy/deploy-on-ec2.sh` runs **ONLY** `docker image prune -f` — it **never** runs `docker system prune --volumes` or touches `pgdata`, `uploads`, `attachments`, `caddy_data`, or `caddy_config`.
- **Off-server backups to Windows:**
  ```powershell
  .\deploy\pull-backup-windows.ps1 -ServerHost <EC2_PUBLIC_IP> -KeyPath "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem"
  ```

---

## 10. Static Elastic IP, GoDaddy DNS, HTTPS Verification & First Admin Login

Follow these steps **in exact order** (detailed DNS instructions in [GODADDY_DNS_GUIDE.md](GODADDY_DNS_GUIDE.md)):

1. **Attach 1 Elastic IP** (required before DNS cutover): Allocate one Elastic IP in `ap-south-1` and immediately associate it with your running `t3.small` instance (never leave an Elastic IP unattached; note the `$0.005/hr` public IPv4 charge).
2. **Update GoDaddy DNS:** Only after the Elastic IP is associated, create/update `A` (`@` → `<ASSOCIATED_ELASTIC_IP>`) and `CNAME` (`www` → `@`). Do **not** modify `MX`, `TXT`, `SPF`, `DKIM`, `DMARC`, or nameservers.
3. **Wait for DNS propagation & verify:** Confirm `nslookup nextstoprussia.in` and `nslookup www.nextstoprussia.in` return your exact Elastic IP.
4. **Enable Caddy HTTPS:** On EC2 via SSH, update `.env` to `SITE_DOMAIN="nextstoprussia.in"` (keeping `EMAIL_MODE="test"` initially), optionally uncomment the `www.{$SITE_DOMAIN}` redirect block in `Caddyfile`, and recreate Caddy:
   ```bash
   docker compose up -d --no-build --no-deps caddy
   ```
5. **Verify HTTPS before entering ANY credentials:**
   ```bash
   curl -I http://nextstoprussia.in/      # Expect HTTP -> HTTPS redirect (308/301)
   curl -I https://nextstoprussia.in/     # Expect valid Let's Encrypt TLS + 200 OK
   docker compose logs --tail=50 caddy    # Confirm certificate obtained without errors
   ```
   Open `https://nextstoprussia.in/` in a browser and confirm the padlock/trusted certificate icon with **no browser security warnings**.
6. **First Administrator Login (HTTPS only):**
   - Navigate to **`https://nextstoprussia.in/admin`** (never HTTP).
   - Sign in with the initial Super Admin account and **immediately change the password**.
   - Open **`https://nextstoprussia.in/admin/settings`**:
     - Set **Canonical Site Domain** to `https://nextstoprussia.in` (no trailing slash).
     - Configure email routing (`default` + `contact.email` = your chosen Gmail inbox; leave `central` and all 11 vertical routes blank if using one inbox initially), while keeping `EMAIL_MODE="test"` until you approve live email testing.
     - Save and confirm the settings save cleanly with no warnings.

---

## 11. Recommended Cron Jobs

```cron
*/15 * * * * cd /home/ubuntu/nextstoprussia && ./deploy/health-monitor.sh >> /var/log/nsr-health.log 2>&1
0 */6 * * * cd /home/ubuntu/nextstoprussia && ./deploy/check-disk.sh >> /var/log/nsr-disk.log 2>&1
0 3 * * * cd /home/ubuntu/nextstoprussia && ./deploy/backup.sh ./backups >> /var/log/nsr-backup.log 2>&1
```
