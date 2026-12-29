#!/usr/bin/env bash
# ==============================================================================
# Safe Production Deployment Script (AWS EC2, GCP, Azure, Hostinger VPS)
# Enforces controlled sequence:
#   1. Verify archive checksum & free disk space
#   2. Preserve current image as :previous for instant rollback
#   3. Verify DB connectivity & take pre-deploy encrypted backup (when live)
#   4. Load pre-built Docker image (ZERO compiling on 1 GiB VM)
#   5. Run one-shot `prisma migrate deploy` & confirm migration status
#   6. Start `app`, wait for healthy, THEN route traffic through Caddy
# Usage: ./deploy/deploy-on-ec2.sh deploy/artifacts/nextstoprussia-app-TAG.tar.gz [--skip-backup]
# ==============================================================================
set -euo pipefail

ARCHIVE="${1:?Provide path to .tar or .tar.gz Docker image archive}"
SKIP_BACKUP="${2:-}"

if [[ ! -f "$ARCHIVE" ]]; then
  echo "ERROR: Archive not found: $ARCHIVE"
  exit 1
fi

load_env_safe() {
  local env_file="$1"
  [[ -f "$env_file" ]] || return 0
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" == *=* ]] || continue
    local key="${line%%=*}"
    local val="${line#*=}"
    key="$(echo "$key" | tr -d '[:space:]')"
    [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || continue
    if [[ "$val" =~ ^\"(.*)\"$ || "$val" =~ ^\'(.*)\'$ ]]; then
      val="${BASH_REMATCH[1]}"
    fi
    # Respect explicit caller environment overrides
    if [[ -z "${!key+x}" ]]; then
      export "${key}=${val}"
    fi
  done < "$env_file"
}

load_env_safe ".env"

APP_IMAGE="${APP_IMAGE:-nextstoprussia-app:latest}"
APP_REPO="${APP_IMAGE%:*}"
PREV_IMAGE="${APP_REPO}:previous"
DB_NAME="${POSTGRES_DB:-corporate_cms}"
DB_USER="${POSTGRES_USER:-cms_user}"
MIN_DEPLOY_FREE_MB="${MIN_DEPLOY_FREE_MB:-1536}"

echo "[1/8] Verifying archive checksum & disk space..."
if [[ -f "${ARCHIVE}.sha256" ]]; then
  (cd "$(dirname "$ARCHIVE")" && sha256sum -c "$(basename "$ARCHIVE").sha256")
else
  echo "  WARNING: No .sha256 file found — skipping archive checksum check."
fi

AVAIL_MB="$(df -Pm / | awk 'NR==2 {print $4}')"
echo "  Available root disk: ${AVAIL_MB} MiB (required: >= ${MIN_DEPLOY_FREE_MB} MiB)"
if [[ "$AVAIL_MB" -lt "$MIN_DEPLOY_FREE_MB" ]]; then
  echo "ERROR: Insufficient free disk space for safe deployment (keeping old image + new image + backup)."
  exit 1
fi

echo "[2/8] Preserving current image for rollback ($PREV_IMAGE)..."
if docker image inspect "$APP_IMAGE" >/dev/null 2>&1; then
  docker tag "$APP_IMAGE" "$PREV_IMAGE"
  echo "  Saved current '$APP_IMAGE' as '$PREV_IMAGE'."
else
  echo "  No existing '$APP_IMAGE' found (first-time install)."
fi

echo "[3/8] Checking existing database state & creating pre-deploy encrypted backup..."
PG_CID="$(docker compose ps -q postgres 2>/dev/null || echo "")"
if [[ -n "$PG_CID" && "$SKIP_BACKUP" != "--skip-backup" ]]; then
  docker compose exec -T postgres pg_isready -U "$DB_USER" -d "$DB_NAME"
  TABLE_COUNT="$(docker compose exec -T postgres psql -U "$DB_USER" -d "$DB_NAME" -Atc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null | tr -d '[:space:]' || echo "0")"
  if [[ "$TABLE_COUNT" -gt 0 ]]; then
    ./deploy/backup.sh ./backups
  else
    echo "  Fresh empty database detected (0 tables) — skipping pre-deploy dump."
  fi
elif [[ "$SKIP_BACKUP" == "--skip-backup" ]]; then
  echo "  --skip-backup specified (ensure you already have a verified encrypted backup!)."
else
  echo "  PostgreSQL container not running yet — starting it first..."
  docker compose up -d --no-build postgres
  for i in $(seq 1 30); do
    STATUS="$(docker compose ps --format json postgres 2>/dev/null | grep -o '"Health":"[^"]*"' | head -n 1 || true)"
    [[ "$STATUS" == *'"healthy"'* ]] && break
    sleep 3
  done
  docker compose exec -T postgres pg_isready -U "$DB_USER" -d "$DB_NAME"
fi

echo "[4/8] Loading new Docker image archive (zero compiling on VM)..."
if [[ "$ARCHIVE" == *.gz ]]; then
  gunzip -c "$ARCHIVE" | docker load
else
  docker load -i "$ARCHIVE"
fi

echo "[5/8] Ensuring PostgreSQL is ready & running one-shot production migrations..."
docker compose up -d --no-build postgres
for i in $(seq 1 20); do
  docker compose exec -T postgres pg_isready -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1 && break
  sleep 2
done
docker compose run --rm --no-deps migrate
echo "  Confirming migration status..."
docker compose run --rm --no-deps migrate node ./node_modules/prisma/build/index.js migrate status

echo "[6/8] Starting application container (without re-running migrations)..."
docker compose up -d --no-build --no-deps app
echo "  Waiting for app health check..."
HEALTHY=0
for i in $(seq 1 30); do
  STATUS="$(docker compose ps --format json app 2>/dev/null | grep -o '"Health":"[^"]*"' | head -n 1 || true)"
  if [[ "$STATUS" == *'"healthy"'* ]]; then
    HEALTHY=1
    echo "  PASS: app is healthy after ${i} checks."
    break
  fi
  sleep 4
done

if [[ "$HEALTHY" -ne 1 ]]; then
  echo "ERROR: New app failed health check! Caddy was NOT switched to it."
  echo "Inspect logs:  docker compose logs --tail=80 app"
  echo "Rollback now:  ./deploy/rollback.sh"
  exit 1
fi

echo "[7/8] Routing traffic through Caddy..."
docker compose up -d --no-build --no-deps caddy

echo "[8/8] Pruning dangling untagged images ONLY (preserving $PREV_IMAGE) & checking host..."
docker image prune -f
docker compose ps
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.CPUPerc}}"
free -m
swapon --show || true
df -h /
echo "Deployment complete! Remove $ARCHIVE once verified. Rollback tag preserved: $PREV_IMAGE"
