# Final Pre-Deployment Review — AWS Free Plan (`ap-south-1` Mumbai)

> **Status:** Local configurations hardened and local Node/DB/encryption tests executed. **Zero AWS resources have been created or modified.**
> **Honest Tooling Note:** `docker` / `docker-compose` / `openssl` / `gpg` are **not installed** on this Windows PC (`wsl`, `ssh`, `scp`, `tar` are installed). Therefore, Docker image build, container `docker stats`, and container-level PostgreSQL restore tests **must be executed once Docker Desktop (or a Linux CI runner) is available** before pushing to EC2.

---

## 1. Memory Optimisation — 1 GiB RAM `t3.micro`

Previous container limits totalled **992 MiB** — too aggressive for a **1,024 MiB** VM after OS + Docker overhead. Updated caps total **676 MiB**, leaving **~348 MiB** real RAM headroom (with **2 GB swap** strictly as a spike safety net, not a RAM substitute):

| Component | Configured Setting | Memory Cap / Estimate | Notes |
|---|---|---|---|
| **Ubuntu 24.04 Kernel + systemd + sshd** | OS baseline | ~150–180 MiB (est.) | Disable unnecessary snap/services after launch |
| **Docker Engine + containerd** | Daemon overhead | ~90–120 MiB (est.) | Standard single-host Docker footprint |
| **`postgres` (`postgres:16-alpine`)** | `shared_buffers=48MB`, `work_mem=2MB`, `maintenance_work_mem=16MB`, `effective_cache_size=128MB`, `max_connections=25`, `max_wal_size=256MB` | **`mem_limit: 192m`** | Right-sized for low-concurrency corporate CMS |
| **`app` (Next.js production)** | `NODE_OPTIONS="--max-old-space-size=320"` | **`mem_limit: 420m`** | **Measured locally:** `107.8 MB` idle / `148.8 MB` under load (2.8× headroom!) |
| **`caddy` (`caddy:2-alpine`)** | `GOMEMLIMIT="48MiB"` | **`mem_limit: 64m`** | Automatic Let's Encrypt HTTPS + gzip/zstd |
| **Total Container Cap** | — | **`676 MiB`** | **~348 MiB headroom** for OS + Docker + page cache |
| **Swapfile (`bootstrap-vps.sh`)** | `/swapfile` | **`2 GB`** | Spike safety buffer only |

---

## 2. Build Strategy — Zero Compiling on EC2 (Zero Paid Registry)

`docker-compose.yml` now uses `image: ${APP_IMAGE:-nextstoprussia-app:latest}` with `pull_policy: never` — EC2 **never** runs `next build`.

Workflow (no paid ECR / Docker Hub required):
1. On **Windows (with Docker Desktop)** or a free Linux CI runner:
   ```powershell
   .\deploy\build-and-export.ps1
   ```
   Builds `--platform linux/amd64`, tags `:<timestamp>` & `:latest`, compresses to `.tar.gz`, and writes a `.sha256` checksum.
2. Transfer securely to EC2:
   ```powershell
   scp -i YOUR_KEY.pem deploy\artifacts\nextstoprussia-app-*.tar.gz* ubuntu@YOUR_EC2_IP:~/nextstoprussia/deploy/artifacts/
   ```
3. Load & deploy on EC2:
   ```bash
   cd ~/nextstoprussia && ./deploy/deploy-on-ec2.sh deploy/artifacts/nextstoprussia-app-*.tar.gz
   ```
   Verifies SHA-256, runs `docker load`, starts containers with `--no-build`, prunes old dangling images, and prints `docker stats`, `free -m`, and `df -h /`.

---

## 3. Disk Storage Budget — `25 GB gp3` Root Volume

| Item | Budgeted Allocation | Measured / Control |
|---|---|---|
| Ubuntu 24.04 + packages | ~3.0 GB | Standard minimal server AMI |
| Swapfile (`/swapfile`) | **2.0 GB** | Created by `deploy/bootstrap-vps.sh` |
| Docker images (`app` + `postgres:16-alpine` + `caddy:2-alpine`) | ~2.5 GB | `deploy-on-ec2.sh` prunes old images automatically |
| Docker JSON logs | **Max 90 MB** | `max-size: 10m`, `max-file: 3` on all 3 services |
| PostgreSQL data (`pgdata`) | ~0.5–1.5 GB | Initial seeded DB (SQLite equiv.): `588 KB` |
| Uploaded media (`uploads`) | **Hard cap: 3.0 GB** | Enforced in code via `MAX_UPLOADS_STORAGE_MB=3072` (returns HTTP `507`) |
| Customer itinerary attachments (`attachments`) | **Hard cap: 1.0 GB** | Enforced in code via `MAX_ATTACHMENTS_STORAGE_MB=1024` (returns HTTP `507`) |
| Local encrypted backups (`backups/`) | ~0.5–2.0 GB | Auto-pruned to latest `KEEP_BACKUPS=3` sets |
| **Estimated Used / Free Headroom** | **~12.5–14.5 GB used** | **~10.5–12.5 GB free** on `25 GB gp3` |

- **Cron monitor:** `deploy/check-disk.sh` exits non-zero and logs warning when `/` exceeds `75%` usage.
- **Measured local repo footprint:** `.next/server` = `14.61 MB`, `.next/static` = `1.36 MB`, `.next/cache` = `55.68 MB`, `prisma/dev.db` = `588 KB` (`.next/dev` = `831.27 MB`, excluded from Docker via `.dockerignore`).

---

## 4. Encrypted Backups & Off-Server Pull (Zero Paid AWS Storage)

- `deploy/backup.sh` now encrypts **both** PostgreSQL dump (`pg_dump --clean --if-exists --no-owner | gzip -9`) and `/app/storage` (`uploads` + `attachments`) using **AES-256-CBC + PBKDF2 (`200,000` iterations, salted)** via `BACKUP_PASSPHRASE` from `.env`, writes a `backup-STAMP.sha256` manifest, and keeps only the latest `KEEP_BACKUPS=3` sets locally.
- `deploy/restore.sh` verifies SHA-256 checksums, decrypts, restores PostgreSQL (`ON_ERROR_STOP=1`) and `/app/storage`, and restarts `app`.
- **Off-server download to Windows PC (no S3 fees):**
  ```powershell
  .\deploy\pull-backup-windows.ps1 -ServerHost YOUR_EC2_IP -KeyPath C:\path\to\key.pem
  ```
  Downloads encrypted files via `scp` and verifies every SHA-256 hash locally. Store `BACKUP_PASSPHRASE` separately in a password manager.

---

## 5. AWS Free Plan & Cost Safety Verification (`ap-south-1`)

> **Do NOT assume older 12-month Free Tier allowances apply to a new 2025–2026 AWS Free Plan account.** Always confirm inside your own **Billing & Cost Management → Free Tier** console.

| Check | Verified Official Info | Action |
|---|---|---|
| **Account Plan** | New **Free Plan**: 6 mo OR up to \$200 credits, hard pause (no overages unless manually upgraded to Paid Plan). Legacy **12-mo Free Tier**: usage-cap based. | Confirm active plan in Billing Console; do **not** upgrade to Paid Plan. |
| **EC2 Eligibility (`ap-south-1`)** | `t3.micro` (Ubuntu 24.04 LTS official AMI) is Free Tier eligible in Mumbai (`ap-south-1`). | Confirm **"Free tier eligible"** badge at launch. |
| **EBS Storage & Snapshots** | Legacy allowance: 30 GB EBS + 1 GB snapshots. Standard snapshot rate in `ap-south-1`: **\$0.05/GB-month** beyond free allowance. | Keep 1× **`25 GB gp3`** root volume; avoid EBS snapshots (use encrypted off-server backups). |
| **Public IPv4** | Billed at **\$0.005/hr (~$3.60/mo)**. Legacy 12-mo Free Tier covers 750 hrs/mo for 1 attached EC2 IPv4. Free Plan deducts from credits if charged. | Use **1** auto-assigned Public IPv4 only. **Never** leave Elastic IPs unattached. |
| **Outbound Data Transfer** | Egress free allowance varies (legacy Free Tier: 1 GB/mo or 100 GB/mo aggregated depending on policy/service); overage in `ap-south-1` ~**\$0.096–$0.138/GB**. | Serve WebP-optimized images; verify active egress allowance in Billing Console. |
| **Strictly Excluded** | NAT Gateways, ALB/NLB, RDS, ElastiCache, Route 53 Hosted Zones, Marketplace/Windows AMIs, CloudWatch paid logs/alarms, S3 paid tiers. | All excluded from architecture. |
| **Budget Guard** | AWS Budgets (free for first 2 budgets). | Create a **\$0.01 / \$1.00** email alert before launch. |

---

## 6. Verification Executed vs Pending

### Passed Locally (Real Execution)
- `npx tsc --noEmit` — **PASS**
- `npx next build` — **PASS** (all 83 routes compiled cleanly)
- `docker-compose.yml` YAML syntax validation (Python `yaml.safe_load`) — **PASS**
- Production `next start` under `NODE_OPTIONS="--max-old-space-size=320"`:
  - Idle memory: **`107.8 MB` WorkingSet / `115.7 MB` Private**
  - Under load (12 SSR routes + attachment upload + DB enquiry write): **`148.8 MB` WorkingSet / `152.2 MB` Private**
- Upload storage quota guards implemented in both `/api/admin/media` (`MAX_UPLOADS_STORAGE_MB`) and `/api/enquiries/attachment` (`MAX_ATTACHMENTS_STORAGE_MB`) — returning HTTP `507` before disk exhaustion.
- Persistence verified across server stop (DB row + attachment file survived).
- AES-256-CBC + PBKDF2 (`200,000` iter) encrypt/decrypt round-trip verified (SHA-256 match, `602,144` bytes).

### Pending (Requires Docker Desktop / Linux Host)
- `docker build --platform linux/amd64` & `docker compose config`
- Live PostgreSQL + Caddy + Next.js container startup & `docker stats` memory measurement
- Container restart persistence & `deploy/backup.sh` → `deploy/restore.sh` end-to-end test inside Docker
- `t3.micro` Ubuntu 24.04 launch (awaiting explicit user approval)
