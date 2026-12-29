#!/usr/bin/env bash
# ==============================================================================
# Cron-ready Disk & Storage Monitor (protects 25 GB EBS root volume)
# Example crontab (every 6 hours):
#   0 */6 * * * /home/ubuntu/nextstoprussia/deploy/check-disk.sh >> /var/log/nsr-disk.log 2>&1
# ==============================================================================
set -euo pipefail

DISK_WARN_PCT="${DISK_WARN_PCT:-75}"
STAMP="$(date -Iseconds)"
USED_PCT="$(df -P / | awk 'NR==2 { gsub("%","",$5); print $5 }')"

echo "[$STAMP] Root disk usage: ${USED_PCT}% (warning threshold: ${DISK_WARN_PCT}%)"
docker system df

if [[ "$USED_PCT" -ge "$DISK_WARN_PCT" ]]; then
  echo "[$STAMP] WARNING: Disk usage ${USED_PCT}% >= ${DISK_WARN_PCT}%! Run 'docker image prune -f', inspect backups/, and review Media Library / enquiry attachments."
  exit 1
fi
