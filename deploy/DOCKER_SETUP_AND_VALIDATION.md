# Docker Desktop (WSL2) Setup & Validation Runbook

> **Production Readiness Gate:** Do **not** deploy to AWS until every section below has been executed and recorded on a real Linux Docker host.
> **Zero Cloud Actions:** Nothing in this guide creates AWS resources or modifies account billing plans.

---

## 1. Install Docker Desktop with WSL2 on Windows (Manual User Step)

1. Confirm WSL2 is enabled (PowerShell as Administrator):
   ```powershell
   wsl --status
   wsl --install -d Ubuntu   # Only if no Linux distro is installed
   ```
2. Download **Docker Desktop for Windows** from https://www.docker.com/products/docker-desktop/ (free for personal/small business use under Docker's license terms — verify your eligibility).
3. During installation, keep **"Use WSL 2 instead of Hyper-V"** checked.
4. Reboot Windows, launch Docker Desktop, then go to **Settings → Resources → WSL Integration** and enable integration with your Ubuntu distro.
5. Confirm in PowerShell:
   ```powershell
   docker --version
   docker compose version
   ```

---

## 2. Run the Full Local Docker Validation Suite

From `C:\Users\Administrator\.gemini\antigravity\scratch\nextstoprussia`:

```bash
# Copy local test env (use SITE_DOMAIN=:80 for localhost HTTP testing)
cp .env.production.example .env
# Edit .env with random POSTGRES_PASSWORD, SESSION_SECRET, INITIAL_ADMIN_PASSWORD, BACKUP_PASSPHRASE

# Run automated config, build, startup, network isolation & backup check
bash deploy/validate-docker-stack.sh
```

### Required Manual Load & Persistence Tests

1. **Create test data via Admin Panel (`http://localhost/admin`)**:
   - 1 Pharmaceutical product + 1 uploaded product image (WebP).
   - 1 University + course.
   - 1 Travel package.
   - 1 Local Guide enquiry + 1 customer itinerary attachment.
2. **Measure real Linux container memory (`docker stats`)** during:
   - Idle
   - Normal browsing (public pages)
   - Admin dashboard usage
   - Product image upload (`sharp` WebP conversion)
   - Enquiry submission & DB writes
   - Concurrent requests (e.g., 10 simultaneous hits to `/` and `/pharmaceutical-business/products`)
3. **Check disk consumption**:
   ```bash
   docker system df
   docker exec $(docker compose ps -q app) du -sh /app/storage/uploads /app/storage/attachments
   ```
4. **Persistence across full container restart**:
   ```bash
   docker compose restart
   # Confirm all 6 created records + uploaded image + attachment remain accessible
   ```
5. **Encrypted backup & clean restore test**:
   ```bash
   ./deploy/backup.sh ./backups-test
   # Copy encrypted files to Windows folder via pull-backup-windows.ps1 (or cp locally)
   # Wipe test volumes (ONLY in local test environment!):
   docker compose down -v
   docker compose up -d --no-build
   ./deploy/restore.sh ./backups-test/backup-STAMP.sha256
   # Confirm all records, WebP image, attachment, and checksums match
   ```

---

## 3. Secure Backup Passphrase Storage & Recovery

- **Algorithm**: `AES-256-GCM` authenticated encryption with `scrypt` (`N=32768, r=8, p=1`), random 16-byte salt, random 12-byte GCM nonce, AAD binding header/salt/nonce, and 16-byte authentication tag ([crypto-backup.mjs](crypto-backup.mjs)).
- **Why this matters**: Unlike AES-256-CBC, AES-256-GCM rejects **any** wrong password, flipped byte, truncated file, or tampered tag **before emitting any plaintext bytes**.
- **Generation**:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
  ```
- **Storage rules**:
  - Store `BACKUP_PASSPHRASE` in `.env` on the server (with `chmod 600 .env`) AND in a **separate offline password manager** (e.g., Bitwarden / KeePassXC).
  - **Never** store the passphrase inside the same folder or backup archive as the `.gcm` files.
  - **Recovery**: If lost, encrypted `.gcm` backups are mathematically unrecoverable — test your recovery copy during the clean restore test above.
- **Alternative tool**: `age` (`age -p -o file.age file`) is equally suitable if you prefer an external CLI tool.
