# Production Database Migrations, Backups & Rollback Runbook

> **Zero Cloud Changes:** Everything here is portable across AWS EC2, GCP, Azure, Hostinger, or any Linux VPS with Docker Compose.
> **Important Hardware Gate:** GitHub Actions validation runs on a larger multi-core runner and does **not** prove production readiness on a 1 GiB `t3.micro`. Complete real target-host checks in [MONITORING_AND_HOST_CHECKLIST.md](MONITORING_AND_HOST_CHECKLIST.md) before sending live customer traffic.

---

## 1. Dual Schema & Migration Strategy (Preserves SQLite Local Dev)

| Environment | Schema File | Migrations | Workflow |
| :--- | :--- | :--- | :--- |
| Local Windows dev | `prisma/schema.prisma` (`provider = "sqlite"`) | None required | `npx prisma db push` against `prisma/dev.db` |
| Production / CI PostgreSQL | `prisma/schema.postgresql.prisma` (`provider = "postgresql"`) | `prisma/migrations-postgresql/` | Controlled one-shot `prisma migrate deploy` |

- `Dockerfile` copies `prisma/schema.postgresql.prisma` → `prisma/schema.prisma` and `prisma/migrations-postgresql/` → `prisma/migrations/` during image build.
- The `app` container starts directly with `node server.js`. It **never** runs `prisma db push` or schema changes automatically on startup or restart.

### Baseline Migration (`0_init`)
Generated via `prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.postgresql.prisma --script` and reviewed (29 tables, 64 indexes, 12 foreign keys, zero destructive statements).

### Baselining an Existing Pre-Phase-4 Database (Previously Created via `db push`)
If a PostgreSQL database already contains production tables from an earlier `db push` deployment, **do not reset or drop data**. Mark the baseline migration as already applied **once**:

```bash
docker compose run --rm --no-deps migrate \
  node ./node_modules/prisma/build/index.js migrate resolve --applied 0_init
docker compose run --rm --no-deps migrate \
  node ./node_modules/prisma/build/index.js migrate status
```

### Creating Future Migrations (Backward-Compatible Expand/Contract)
1. Edit **both** `prisma/schema.prisma` (SQLite) and `prisma/schema.postgresql.prisma` (PostgreSQL) identically except for `provider`.
2. Generate the PostgreSQL migration SQL without touching production:
   ```bash
   npx prisma migrate diff \
     --from-migrations prisma/migrations-postgresql \
     --to-schema-datamodel prisma/schema.postgresql.prisma \
     --shadow-database-url "$SHADOW_POSTGRES_URL" \
     --script > prisma/migrations-postgresql/<YYYYMMDDHHMMSS_name>/migration.sql
   ```
3. Review every line of `migration.sql` carefully before committing:
   - Prefer **additive / backward-compatible** changes (new nullable columns, new tables, new indexes) so the previous Docker image continues working if you roll back.
   - Split breaking renames/drops into two deployments (expand → migrate code/data → contract).
4. Validate on branch via GitHub Actions before merging to `main`.

---

## 2. Controlled Production Deployment Sequence

`deploy/deploy-on-ec2.sh` executes this exact order:

1. Verify incoming `.tar.gz.sha256` checksum and minimum free root disk (`MIN_DEPLOY_FREE_MB`, default `1536 MiB`).
2. Tag current `APP_IMAGE` as `nextstoprussia-app:previous` (instant rollback image preserved).
3. Verify PostgreSQL connectivity (`pg_isready`) and take an **authenticated encrypted backup** (`./deploy/backup.sh ./backups`) if the database already has tables.
4. `docker load` the pre-built image archive (zero compiling on the 1 GiB VM).
5. Run the **one-shot `migrate` service** (`docker compose run --rm --no-deps migrate`) executing `prisma migrate deploy` (PostgreSQL advisory-locked against concurrent runs), then confirm `prisma migrate status`.
6. Start `app` (`docker compose up -d --no-build --no-deps app`) and wait for Docker healthcheck (`robots.txt`).
7. Route traffic through Caddy (`docker compose up -d --no-build --no-deps caddy`).
8. Prune **only dangling untagged images** (keeps `:previous` tag intact) and print `docker stats`, `free -m`, `swapon --show`, and `df -h /`.

In `docker-compose.yml`, `app` also depends on `migrate: condition: service_completed_successfully` and `caddy` depends on `app: condition: service_healthy`, preventing accidental un-migrated or unhealthy traffic routing during `docker compose up -d`.

> **Concurrency note:** Prisma's `migrate deploy` acquires PostgreSQL's session advisory lock, preventing two simultaneous runs from corrupting `_prisma_migrations`. Even with multiple app replicas in the future, run `migrate` strictly as a single one-shot job.

---

## 3. Rollback Procedure & Limitations

Run:
```bash
./deploy/rollback.sh
```

**What is preserved intact:**
- `pgdata` (PostgreSQL database volume)
- `uploads` and `attachments` volumes
- `caddy_data` and `caddy_config` (TLS certificates & ACME state)
- `.env` (secrets & configuration)
- `backups/` (encrypted backups)

**CRITICAL LIMITATION — Non-Backward-Compatible Migrations:**
- Rolling back the Docker image tag (`:previous` → `:latest`) **does not reverse SQL schema or data changes**.
- If a migration **dropped or renamed a column/table, changed a column type, added a `NOT NULL` constraint without a default, or mutated existing rows destructively**, the previous app version may crash or corrupt data against the migrated database.
- In that scenario, you **must restore the pre-deploy encrypted backup** taken in step 3:
  ```bash
  ./deploy/restore.sh ./backups/backup-<STAMP>.sha256
  ./deploy/rollback.sh
  ```
- **Data-loss window:** Any enquiries, media uploads, or edits saved *after* the pre-deploy backup timestamp will be lost during a full DB/storage restore. Schedule breaking migrations during low-traffic maintenance windows and pull an off-server copy to Windows (`deploy/pull-backup-windows.ps1`) first.

---

## 4. Backup Retention & Realistic `25 GB gp3` Disk Budget

### Retention Rules (`deploy/backup.sh`)
- `KEEP_BACKUPS` (default `3`, **minimum enforced `>= 1`**): keeps the newest `N` *complete verified* backup sets (`.sql.gz.gcm` + `.tar.gz.gcm` + `.sha256`).
- Verifies `sha256sum -c` on the new manifest **before** pruning old sets.
- Never deletes the last known good backup automatically.
- Pre-backup disk guard requires `(2.5 × (DB + storage)) + MIN_FREE_DISK_MB` (`1024 MiB` default) free before writing temp or encrypted files.
- Pre-restore disk guard (`deploy/restore.sh`) requires `(4 × encrypted_backup_size) + MIN_FREE_DISK_MB` free before decrypting.

### Worst-Case `25 GB gp3` Storage Calculation
*(Note: Local/on-server backups are **not** off-server disaster recovery. Pull encrypted backups to Windows with `deploy/pull-backup-windows.ps1`.)*

| Item | Realistic Active | Worst-Case Capped |
| :--- | :--- | :--- |
| Ubuntu 24.04 LTS + apt/security updates | `3.2 GB` | `3.5 GB` |
| Docker Engine + containerd | `0.9 GB` | `1.0 GB` |
| Swap file (`2 GB` safety cushion) | `2.0 GB` | `2.0 GB` |
| Current images (`app` `~0.61 GB` + `postgres` `~0.27 GB` + `caddy` `~0.05 GB`) | `0.93 GB` | `0.93 GB` |
| Previous rollback image (`nextstoprussia-app:previous`) | `0.61 GB` | `0.61 GB` |
| Live PostgreSQL data + WAL (`max_wal_size=256MB`) | `0.2–0.5 GB` | `1.0 GB` |
| Live media uploads (`MAX_UPLOADS_STORAGE_MB=3072`) | `0.1–1.0 GB` | `3.0 GB` |
| Live customer attachments (`MAX_ATTACHMENTS_STORAGE_MB=1024`) | `0.05–0.3 GB` | `1.0 GB` |
| 3 retained encrypted backups (DB dump + uploads + attachments) | `~0.5–1.5 GB` | `~6.0–9.0 GB` (if uploads/attachments are full!) |
| Temporary encryption scratch files (during active backup) | `~0.2–0.5 GB` | `~2.0 GB` (guarded by pre-backup check) |
| Rotated Docker logs (`3 × 10 MB × 3` containers) + journal | `0.15 GB` | `0.25 GB` |
| **Total** | **`~8.8–11.6 GB` / `25 GB`** | **`~21.3–24.3 GB` / `25 GB`** |

> **Key sizing warning:** If `/app/storage/uploads` grows toward the full `3 GB` cap AND `/app/storage/attachments` reaches `1 GB`, keeping **3 full encrypted copies locally** on a `25 GB` disk consumes `~9–12 GB` by itself. Lower `KEEP_BACKUPS=2` (or `1` local + off-server copies on Windows/external storage), or lower `MAX_UPLOADS_STORAGE_MB` / `MAX_ATTACHMENTS_STORAGE_MB` accordingly.
