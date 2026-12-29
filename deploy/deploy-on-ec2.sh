#!/usr/bin/env bash
# ==============================================================================
# Load a pre-built Docker image archive on EC2 and deploy WITHOUT compiling.
# Usage: ./deploy/deploy-on-ec2.sh deploy/artifacts/nextstoprussia-app-TAG.tar.gz
# ==============================================================================
set -euo pipefail

ARCHIVE="${1:?Provide path to .tar or .tar.gz Docker image archive}"
if [[ ! -f "$ARCHIVE" ]]; then
  echo "ERROR: Archive not found: $ARCHIVE"
  exit 1
fi

if [[ -f "${ARCHIVE}.sha256" ]]; then
  echo "[1/5] Verifying SHA-256 checksum..."
  (cd "$(dirname "$ARCHIVE")" && sha256sum -c "$(basename "$ARCHIVE").sha256")
else
  echo "[1/5] No .sha256 file found — skipping checksum verification."
fi

echo "[2/5] Loading Docker image archive..."
if [[ "$ARCHIVE" == *.gz ]]; then
  gunzip -c "$ARCHIVE" | docker load
else
  docker load -i "$ARCHIVE"
fi

echo "[3/5] Starting stack with docker compose (no build on EC2)..."
docker compose up -d --no-build --remove-orphans

echo "[4/5] Cleaning up old unused Docker images to protect 25 GB EBS disk..."
docker image prune -f

echo "[5/5] Status, memory, and disk check:"
docker compose ps
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.CPUPerc}}"
free -m
df -h /
echo "Deployment complete. You may remove $ARCHIVE once verified healthy."
