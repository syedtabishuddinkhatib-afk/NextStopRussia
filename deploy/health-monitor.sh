#!/usr/bin/env bash
# ==============================================================================
# Zero-Cost Host Resource & Application Health Monitor (cron-ready)
# Checks: Memory & swap, CPU load, root disk, container restarts/OOM,
#         PostgreSQL health & connections, and app HTTP response time.
# Example crontab (every 15 minutes):
#   */15 * * * * cd /home/ubuntu/nextstoprussia && ./deploy/health-monitor.sh >> /var/log/nsr-health.log 2>&1
# ==============================================================================
set -euo pipefail

DISK_WARN_PCT="${DISK_WARN_PCT:-75}"
MEM_AVAIL_MIN_MB="${MEM_AVAIL_MIN_MB:-80}"
SWAP_WARN_PCT="${SWAP_WARN_PCT:-50}"
MAX_RESTARTS="${MAX_RESTARTS:-0}"
PROBE_URL="${PROBE_URL:-http://127.0.0.1/robots.txt}"

STAMP="$(date -Iseconds)"
FAILED=0

echo "=== [$STAMP] Host & Stack Health Check ==="

# 1. Memory & Swap
MEM_AVAIL_MB="$(free -m | awk '/Mem:/ {print $7}')"
MEM_TOTAL_MB="$(free -m | awk '/Mem:/ {print $2}')"
SWAP_TOTAL_MB="$(free -m | awk '/Swap:/ {print $2}')"
SWAP_USED_MB="$(free -m | awk '/Swap:/ {print $3}')"
SWAP_PCT=0
if [[ "$SWAP_TOTAL_MB" -gt 0 ]]; then
  SWAP_PCT=$(( SWAP_USED_MB * 100 / SWAP_TOTAL_MB ))
fi
echo "Memory: ${MEM_AVAIL_MB} MiB available / ${MEM_TOTAL_MB} MiB total"
echo "Swap:   ${SWAP_USED_MB} MiB used / ${SWAP_TOTAL_MB} MiB total (${SWAP_PCT}%)"
if [[ "$MEM_AVAIL_MB" -lt "$MEM_AVAIL_MIN_MB" ]]; then
  echo "  WARN: Available RAM below ${MEM_AVAIL_MIN_MB} MiB!"
  FAILED=1
fi
if [[ "$SWAP_PCT" -ge "$SWAP_WARN_PCT" ]]; then
  echo "  WARN: Swap usage >= ${SWAP_WARN_PCT}% (sustained pressure on 1 GiB host)!"
  FAILED=1
fi

# 2. CPU Load Average
LOAD="$(awk '{print $1, $2, $3}' /proc/loadavg)"
CORES="$(nproc)"
echo "CPU:    loadavg=(${LOAD}) cores=${CORES}"

# 3. Root Disk
DISK_PCT="$(df -P / | awk 'NR==2 { gsub("%","",$5); print $5 }')"
DISK_FREE="$(df -Ph / | awk 'NR==2 {print $4}')"
echo "Disk:   ${DISK_PCT}% used (${DISK_FREE} free on /)"
if [[ "$DISK_PCT" -ge "$DISK_WARN_PCT" ]]; then
  echo "  WARN: Root disk usage >= ${DISK_WARN_PCT}%!"
  FAILED=1
fi

# 4. Docker container status, restarts, OOMKilled
echo "Containers:"
for SVC in postgres app caddy; do
  CID="$(docker compose ps -q "$SVC" 2>/dev/null || echo "")"
  if [[ -z "$CID" ]]; then
    echo "  ${SVC}: MISSING/NOT RUNNING"
    FAILED=1
    continue
  fi
  INFO="$(docker inspect "$CID" --format 'status={{.State.Status}} health={{if .State.Health}}{{.State.Health.Status}}{{else}}n/a{{end}} restarts={{.RestartCount}} oom={{.State.OOMKilled}}')"
  RESTARTS="$(docker inspect "$CID" --format '{{.RestartCount}}')"
  OOM="$(docker inspect "$CID" --format '{{.State.OOMKilled}}')"
  echo "  ${SVC}: ${INFO}"
  if [[ "$OOM" == "true" ]]; then
    echo "    WARN: ${SVC} was OOM-killed!"
    FAILED=1
  fi
  if [[ "$RESTARTS" -gt "$MAX_RESTARTS" ]]; then
    echo "    WARN: ${SVC} RestartCount=${RESTARTS} > ${MAX_RESTARTS}!"
    FAILED=1
  fi
done

# 5. PostgreSQL health & active connections
DB_USER="$(grep -E '^POSTGRES_USER=' .env 2>/dev/null | head -n 1 | cut -d= -f2- | tr -d '\"' | tr -d "'" || echo "cms_user")"
DB_NAME="$(grep -E '^POSTGRES_DB=' .env 2>/dev/null | head -n 1 | cut -d= -f2- | tr -d '\"' | tr -d "'" || echo "corporate_cms")"
if docker compose exec -T postgres pg_isready -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; then
  CONNS="$(docker compose exec -T postgres psql -U "$DB_USER" -d "$DB_NAME" -Atc "SELECT count(*) FROM pg_stat_activity WHERE datname = current_database();" 2>/dev/null || echo "?")"
  DB_SIZE="$(docker compose exec -T postgres psql -U "$DB_USER" -d "$DB_NAME" -Atc "SELECT pg_size_pretty(pg_database_size(current_database()));" 2>/dev/null || echo "?")"
  echo "PostgreSQL: healthy (size=${DB_SIZE}, connections=${CONNS})"
else
  echo "PostgreSQL: UNHEALTHY"
  FAILED=1
fi

# 6. Backup freshness check (verifies recent manifest exists, no customer PII logged)
BACKUP_DIR="${BACKUP_DIR:-./backups}"
BACKUP_MAX_AGE_HOURS="${BACKUP_MAX_AGE_HOURS:-36}"
if [[ -d "$BACKUP_DIR" ]]; then
  LATEST_MANIFEST="$(ls -1t "$BACKUP_DIR"/backup-*.sha256 2>/dev/null | head -n 1 || true)"
  if [[ -z "$LATEST_MANIFEST" ]]; then
    echo "Backup: NONE FOUND in ${BACKUP_DIR}"
  else
    MTIME="$(stat -c %Y "$LATEST_MANIFEST" 2>/dev/null || echo "0")"
    NOW="$(date +%s)"
    AGE_HRS=$(( (NOW - MTIME) / 3600 ))
    echo "Backup: latest=$(basename "$LATEST_MANIFEST") age=${AGE_HRS}h (max=${BACKUP_MAX_AGE_HOURS}h)"
    if [[ "$AGE_HRS" -gt "$BACKUP_MAX_AGE_HOURS" ]]; then
      echo "  WARN: Latest backup is older than ${BACKUP_MAX_AGE_HOURS}h!"
      FAILED=1
    fi
  fi
else
  echo "Backup: directory '${BACKUP_DIR}' not created yet"
fi

# 7. App HTTP response code & latency (via direct app IP or configured PROBE_URL)
APP_CID="$(docker compose ps -q app 2>/dev/null || echo "")"
if [[ -n "$APP_CID" ]]; then
  APP_IP="$(docker inspect -f '{{range.NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$APP_CID" 2>/dev/null | head -n 1 || echo "")"
  TARGET="http://${APP_IP}:3000/robots.txt"
  RESP="$(curl -s -o /dev/null -w "%{http_code} %{time_total}" --max-time 10 "$TARGET" 2>/dev/null || echo "000 0")"
  echo "App direct probe (${TARGET}): status/latency=${RESP}s"
  CODE="$(echo "$RESP" | awk '{print $1}')"
  if [[ "$CODE" != "200" ]]; then
    echo "  WARN: Direct app probe returned HTTP ${CODE}!"
    FAILED=1
  fi
fi

if [[ "$FAILED" -ne 0 ]]; then
  echo "STATUS: WARN (one or more thresholds breached)"
  exit 1
fi
echo "STATUS: OK"
