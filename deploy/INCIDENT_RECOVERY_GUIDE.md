# Simple Incident Recovery Guide (For Business Owner & Operators)

> Keep a printed or offline copy of this guide, your SSH key location, and your `BACKUP_PASSPHRASE` (in a separate password manager).

---

## Quick Diagnostic Command (Run First)
```bash
cd /home/ubuntu/nextstoprussia
./deploy/health-monitor.sh
docker compose ps
```

---

## Common Incidents & Exact Recovery Steps

### 1. Website Shows Error / Won't Load
1. Check container status: `docker compose ps`
2. If `app` is stopped/unhealthy, check recent logs:
   ```bash
   docker compose logs --tail=80 app
   ```
3. Restart `app` safely (does **not** touch data or run migrations):
   ```bash
   docker compose restart app
   ```
4. If `caddy` is unhealthy or DNS/TLS changed:
   ```bash
   docker compose logs --tail=80 caddy
   docker compose restart caddy
   ```

### 2. A New Deployment Broke the Website
- Run the instant rollback (preserves DB, uploads, Caddy certs, and `.env`):
  ```bash
  ./deploy/rollback.sh
  ```
- **If the deployment ran a non-backward-compatible database migration**, restore the pre-deploy encrypted backup taken automatically by `deploy-on-ec2.sh`:
  ```bash
  ls -lh ./backups/
  ./deploy/restore.sh ./backups/backup-<STAMP>.sha256
  ./deploy/rollback.sh
  ```

### 3. Disk Full Warning (`>= 75%` used)
1. Check what is using space:
   ```bash
   df -h /
   docker system df
   du -sh ./backups ./deploy/artifacts
   ```
2. Safe cleanups (do **NOT** delete `pgdata`, `uploads`, `attachments`, or `caddy_data`!):
   - Remove old uploaded `.tar.gz` image archives in `deploy/artifacts/` after verifying deployment.
   - Clean dangling Docker layers: `docker image prune -f`
   - Pull older encrypted backups to Windows (`deploy/pull-backup-windows.ps1`), then adjust `KEEP_BACKUPS` (never below `1`).
   - Delete unused old files in `/admin/media`.

### 4. Suspected Compromised Admin Password
1. Log in to `/admin` immediately (or another Super Admin account) and **change the password** (automatically signs out all other devices/sessions).
2. Or deactivate the compromised account under `/admin/users` (immediately revokes all sessions).
3. Review `/admin/audit-logs` for unexpected logins, role changes, or content edits.
4. Rotate `SESSION_SECRET` in `.env` and restart `app` to invalidate every session across all users if needed.

### 5. Spam Enquiry Surge
1. Check `/admin/enquiries` and mark spam entries as `Spam` (do not click suspicious links inside enquiry messages).
2. Temporarily lower `RATE_LIMIT_ENQUIRY_MAX` in `.env` (e.g., `5`) and restart `app`.
3. Consider enabling Cloudflare (free tier) proxy & Bot Fight Mode in front of your domain.

### 6. Database Won't Start or Full Server Loss
1. On a healthy VPS, check PostgreSQL logs: `docker compose logs --tail=80 postgres`.
2. If moving to a brand-new VPS:
   - Run `deploy/bootstrap-vps.sh`.
   - Copy `.env`, `docker-compose.yml`, `Caddyfile`, `deploy/`, pre-built Docker image archive, and your **off-server encrypted backup** from Windows.
   - Run `docker load`, start `postgres` + `migrate` + `app` + `caddy`, then run `./deploy/restore.sh ./backups/backup-<STAMP>.sha256` and confirm with `./deploy/health-monitor.sh`.

### Log Privacy Note
Application mail logs in `log` mode never print customer email addresses or enquiry messages. Still treat `docker compose logs` and `/var/log/nsr-*.log` as internal operational logs — do not post them publicly.
