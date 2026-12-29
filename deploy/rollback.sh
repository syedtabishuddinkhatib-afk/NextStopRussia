#!/usr/bin/env bash
# ==============================================================================
# Application Rollback Script (Preserves DB, Uploads, Caddy Certs & .env)
# Restores the previous Docker image tag WITHOUT running `docker compose down -v`.
# IMPORTANT: Only safe automatically for backward-compatible migrations.
#            If a migration dropped/renamed columns or mutated data destructively,
#            restore the pre-deploy encrypted backup with deploy/restore.sh!
# Usage: ./deploy/rollback.sh [rollback_image_tag]
# ==============================================================================
set -euo pipefail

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
ROLLBACK_TAG="${1:-${APP_REPO}:previous}"

if ! docker image inspect "$ROLLBACK_TAG" >/dev/null 2>&1; then
  echo "ERROR: Rollback image '$ROLLBACK_TAG' not found."
  echo "Available local images for ${APP_REPO}:"
  docker images "$APP_REPO" || true
  exit 1
fi

echo "=========================================================================="
echo "  ROLLBACK WARNING — Database Migration Compatibility"
echo "=========================================================================="
echo "  Rolling back app container: $APP_IMAGE <- $ROLLBACK_TAG"
echo "  Preserved intact: pgdata, uploads, attachments, caddy_data, caddy_config, .env"
echo "  NOTE: If the failed deployment applied a NON-backward-compatible migration"
echo "        (dropped/renamed columns, altered types, destructive data change),"
echo "        you MUST ALSO restore your pre-deploy encrypted backup using:"
echo "          ./deploy/restore.sh ./backups/backup-<STAMP>.sha256"
echo "=========================================================================="

echo "[1/4] Tagging rollback image as active ($APP_IMAGE)..."
docker tag "$ROLLBACK_TAG" "$APP_IMAGE"

echo "[2/4] Recreating app container only (DB, uploads, Caddy certs & .env untouched)..."
docker compose up -d --no-build --no-deps app

echo "[3/4] Waiting for rolled-back app to become healthy..."
HEALTHY=0
for i in $(seq 1 30); do
  STATUS="$(docker compose ps --format json app 2>/dev/null | grep -o '"Health":"[^"]*"' | head -n 1 || true)"
  if [[ "$STATUS" == *'"healthy"'* ]]; then
    HEALTHY=1
    echo "  PASS: rolled-back app is healthy after ${i} checks."
    break
  fi
  sleep 4
done

if [[ "$HEALTHY" -ne 1 ]]; then
  echo "ERROR: Rolled-back app did not become healthy! Inspect logs:"
  docker compose logs --tail=80 app
  exit 1
fi

echo "[4/4] Verifying Caddy status & migration state..."
docker compose up -d --no-build --no-deps caddy
docker compose ps
docker compose run --rm --no-deps migrate node ./node_modules/prisma/build/index.js migrate status || true
echo "Rollback complete! Verify key pages, login, media, and enquiries manually."
