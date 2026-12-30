# AWS Free Plan Checklist — `t3.small` (`ap-south-1` Mumbai)

> **Status:** Deployment artifacts and documentation prepared for **`t3.small` (`2 vCPU / 2 GiB RAM / 30 GB gp3`, `linux/amd64`)**. **Zero AWS resources have been created or modified.**
> **Complete step-by-step guide:** See [AWS_EC2_DEPLOYMENT_RUNBOOK.md](AWS_EC2_DEPLOYMENT_RUNBOOK.md).

---

## 1. Memory Sizing — `t3.small` (`2 GiB RAM` + `2 GB` Swap)

| Component | Configured Setting | Memory Cap / Measured Peak |
| :--- | :--- | :--- |
| **Ubuntu 24.04 LTS + systemd + sshd** | OS baseline | ~150–200 MiB (est.) |
| **Docker Engine + containerd** | Daemon overhead | ~90–120 MiB (est.) |
| **`postgres` (`postgres:16-alpine`)** | `shared_buffers=48MB`, `work_mem=2MB`, `max_connections=25`, `max_wal_size=256MB` | Cap: **`192 MiB`** \| CI peak: `51.5–66.2 MiB` |
| **`app` (Next.js standalone, UID `1001`)** | `NODE_OPTIONS="--max-old-space-size=320"` | Cap: **`420 MiB`** \| CI peak: `81.1–115.6 MiB` |
| **`caddy` (`caddy:2-alpine`)** | `GOMEMLIMIT="48MiB"` | Cap: **`64 MiB`** \| CI peak: `21.9–23.7 MiB` |
| **Total Steady-State Container Cap** | — | **`676 MiB`** (~`1,370 MiB` free on `2 GiB` `t3.small`!) |
| **One-shot `migrate` service** | `prisma migrate deploy`, `restart: "no"` | Transient cap: `256 MiB` (exits before `app` starts) |
| **Swapfile (`bootstrap-vps.sh`)** | `/swapfile` | **`2 GB`** safety buffer |

---

## 2. Build Strategy — Zero Compiling on EC2 (Zero Paid Registry)

Use manual GitHub Actions workflow **`.github/workflows/aws-amd64-image-artifact.yml`**:
- Builds `--platform linux/amd64` on `ubuntu-latest` (no Docker Hub / ECR needed).
- Scans `/app` for forbidden `.env*`, `*.db`, `*.pem`, `*.key` files.
- Verifies non-root UID `1001`, Prisma CLI, baseline migration, seed bundle, and Sharp/libvips.
- Boots and tests the disposable Docker Compose stack (`postgres` + `migrate` + `app` + `caddy`).
- Exports `nextstoprussia-app-*-amd64.tar.gz` + `.sha256` with **3-day retention**.

---

## 3. Conservative `30 GB gp3` Storage Budget

- `MAX_UPLOADS_STORAGE_MB="2048"` (`~2 GB` hard cap, HTTP `507` when exceeded)
- `MAX_ATTACHMENTS_STORAGE_MB="512"` (`~512 MB` hard cap, HTTP `507` when exceeded)
- `KEEP_BACKUPS="2"` (max 2 complete local encrypted sets; `deploy/backup.sh` enforces `>= 1` and checks disk space before dumping!)
- Worst-case total (incl. OS, Docker, `2 GB` swap, current + `:previous` images, logs, full uploads/attachments, 2 local backups, temp scratch): **`~19.7–22.7 GB` / `30 GB`** (`~7.3–10.3 GB` free headroom).
- **Never** prune PostgreSQL or upload volumes (`deploy-on-ec2.sh` uses `docker image prune -f` only).

---

## 4. Authenticated Encrypted Backups (**AES-256-GCM + scrypt**)

- `deploy/backup.sh` and `deploy/restore.sh` use **`deploy/crypto-backup.mjs`** with **authenticated `AES-256-GCM` + `scrypt` (`N=32768, r=8, p=1`)**, random 16-byte salt, random 12-byte nonce, AAD binding, and 16-byte authentication tag (replacing the earlier CBC approach).
- SHA-256 manifest is verified **before** pruning old local backups and **before** decrypting during restore.
- Any wrong passphrase, flipped byte, truncated file, or tampered tag is rejected **before emitting plaintext**.
- Pull off-server copies to Windows regularly (no S3 fees):
  ```powershell
  .\deploy\pull-backup-windows.ps1 -ServerHost <EC2_PUBLIC_IP> -KeyPath "$env:USERPROFILE\.ssh\nextstoprussia-ec2.pem"
  ```

---

## 5. AWS Free Plan Cost & Credit Controls (`ap-south-1`)

- Keep **CPU credit mode = Standard** (never Unlimited) on `t3.small`.
- Confirm active Free Plan credits (`>= $100`) and expiration date in **AWS Billing & Cost Management**.
- Set AWS Budgets email alerts (`$1`, `$10`, `$50` — first 2 budgets are free).
- Auto-assigned public IPv4 is acceptable for initial temporary testing, **but can change after stop/start** — allocate and associate **1 Elastic IP** before GoDaddy DNS cutover.
- Public IPv4 carries an hourly charge (**`$0.005/hr`** ≈ `$3.60–$3.72/month`, whether in-use or unattached — check Free Plan credit coverage). **Never** leave an Elastic IP unattached; release it immediately if the instance is permanently terminated.
- **HTTPS-only Admin login:** Keep pre-DNS setup strictly SSH-based; perform first `/admin` login, initial password change, and email settings configuration only **after** GoDaddy DNS points to the Elastic IP and Caddy HTTPS is verified.
- **Strictly excluded:** RDS, NAT Gateway, ALB/NLB, EFS, ECR, Route 53 Hosted Zones, Windows AMIs, paid CloudWatch alarms.
