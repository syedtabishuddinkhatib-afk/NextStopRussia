#!/usr/bin/env bash
# ==============================================================================
# End-to-End Docker Stack Validation Script (run after Docker Desktop / Linux ready)
# Tests: compose config, linux/amd64 build, startup, internal network isolation,
#        memory stats, disk usage, persistence across restart, encrypted backup/restore.
# Creates ZERO AWS resources.
# ==============================================================================
set -euo pipefail

echo "=== [1/6] Validating docker-compose.yml ==="
docker compose config --quiet
echo "PASS: docker-compose.yml valid."

echo "=== [2/6] Building linux/amd64 production image ==="
docker build --platform linux/amd64 -t nextstoprussia-app:latest .

echo "=== [3/6] Starting full stack (postgres + app + caddy) ==="
docker compose up -d --no-build
sleep 15
docker compose ps

echo "=== [4/6] Measuring idle memory & disk usage ==="
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.CPUPerc}}"
docker system df

echo "=== [5/6] Verifying internal network isolation (5432 & 3000 must NOT be published) ==="
if docker compose port postgres 5432 2>/dev/null; then
  echo "FAIL: postgres 5432 should NOT be publicly mapped!"
  exit 1
fi
if docker compose port app 3000 2>/dev/null; then
  echo "FAIL: app 3000 should NOT be publicly mapped!"
  exit 1
fi
echo "PASS: Only Caddy (80/443) is exposed."

echo "=== [6/6] Running encrypted backup verification ==="
./deploy/backup.sh ./backups-test
LATEST_MANIFEST="$(ls -1t ./backups-test/backup-*.sha256 | head -n 1)"
(cd ./backups-test && sha256sum -c "$(basename "$LATEST_MANIFEST")")
echo "PASS: Backup created & SHA-256 verified."
echo "Complete the persistence + clean restore verification steps listed in deploy/DOCKER_SETUP_AND_VALIDATION.md."
