#!/usr/bin/env bash
# ==============================================================================
# Authenticated Encrypted Restore Script (AES-256-GCM + scrypt)
# Verifies SHA-256 manifest, free disk space, GCM auth tag, and archive integrity
# BEFORE releasing any plaintext or touching PostgreSQL / /app/storage.
# Usage: ./deploy/restore.sh ./backups/backup-STAMP.sha256 [--yes]
# ==============================================================================
set -euo pipefail

MANIFEST="${1:?Provide path to backup-STAMP.sha256}"
AUTO_YES="${2:-}"
BACKUP_DIR="$(dirname "$MANIFEST")"

if [[ ! -f "$MANIFEST" ]]; then
  echo "ERROR: Manifest not found: $MANIFEST"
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

if [[ -z "${BACKUP_PASSPHRASE:-}" ]]; then
  echo "ERROR: BACKUP_PASSPHRASE must be set in .env or environment."
  exit 1
fi

DB_NAME="${POSTGRES_DB:-corporate_cms}"
DB_USER="${POSTGRES_USER:-cms_user}"
MIN_FREE_DISK_MB="${MIN_FREE_DISK_MB:-1024}"

echo "[1/6] Verifying SHA-256 manifest checksums..."
(cd "$BACKUP_DIR" && sha256sum -c "$(basename "$MANIFEST")")

DB_ENC="$(grep 'db-.*\.sql\.gz\.gcm' "$MANIFEST" | awk '{print $2}')"
STORAGE_ENC="$(grep 'storage-.*\.tar\.gz\.gcm' "$MANIFEST" | awk '{print $2}')"

if [[ -z "$DB_ENC" || -z "$STORAGE_ENC" ]]; then
  echo "ERROR: Manifest is missing expected db/storage archive entries."
  exit 1
fi

# ── Pre-restore disk-space check ──────────────────────────────────────────────
echo "[2/6] Checking available disk space before decryption & restore..."
DB_ENC_BYTES="$(stat -c%s "$BACKUP_DIR/$DB_ENC" 2>/dev/null || echo "0")"
ST_ENC_BYTES="$(stat -c%s "$BACKUP_DIR/$STORAGE_ENC" 2>/dev/null || echo "0")"
# Require 4x encrypted size (decrypted archive + extracted storage/DB growth) + safety floor
EST_NEEDED_MB=$(( ((DB_ENC_BYTES + ST_ENC_BYTES) * 4) / 1048576 + MIN_FREE_DISK_MB ))
TMP_BASE="${TMPDIR:-/tmp}"
TMP_AVAIL_MB="$(df -Pm "$TMP_BASE" | awk 'NR==2 {print $4}')"
ROOT_AVAIL_MB="$(df -Pm / | awk 'NR==2 {print $4}')"

echo "  Encrypted backup size: $(( (DB_ENC_BYTES + ST_ENC_BYTES) / 1048576 )) MiB"
echo "  Required free space:   ${EST_NEEDED_MB} MiB (incl. ${MIN_FREE_DISK_MB} MiB safety floor)"
echo "  Available (tmp / /):   ${TMP_AVAIL_MB} MiB / ${ROOT_AVAIL_MB} MiB"

if [[ "$TMP_AVAIL_MB" -lt "$EST_NEEDED_MB" || "$ROOT_AVAIL_MB" -lt "$EST_NEEDED_MB" ]]; then
  echo "ERROR: Insufficient free disk space to safely decrypt and restore. Aborting — live data untouched."
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
chmod 700 "$TMP_DIR"

echo "[3/6] Authenticating & decrypting both archives to isolated temp dir..."
# Wrong passphrase, corrupted ciphertext, or tampered auth tag aborts HERE before touching live DB!
node deploy/crypto-backup.mjs decrypt "$BACKUP_DIR/$DB_ENC" "$TMP_DIR/db.sql.gz"
node deploy/crypto-backup.mjs decrypt "$BACKUP_DIR/$STORAGE_ENC" "$TMP_DIR/storage.tar.gz"
gzip -t "$TMP_DIR/db.sql.gz"
tar -tzf "$TMP_DIR/storage.tar.gz" > /dev/null
echo "  Archives authenticated and integrity-verified."

if [[ "$AUTO_YES" != "--yes" ]]; then
  echo "WARNING: Verification passed. This will overwrite database '$DB_NAME' and /app/storage."
  read -r -p "Type YES to continue: " CONFIRM
  if [[ "$CONFIRM" != "YES" ]]; then
    echo "Aborted. Live database and storage untouched."
    exit 1
  fi
fi

echo "[4/6] Restoring PostgreSQL database..."
gunzip -c "$TMP_DIR/db.sql.gz" | docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d "$DB_NAME"

echo "[5/6] Restoring uploaded media & itinerary attachments..."
docker compose exec -T app tar -xzf - -C /app < "$TMP_DIR/storage.tar.gz"

echo "[6/6] Restarting app container and checking migration status..."
docker compose restart app
sleep 5
docker compose run --rm --no-deps migrate node ./node_modules/prisma/build/index.js migrate status || {
  echo "WARNING: 'prisma migrate status' reported pending or mismatched migrations — inspect before serving live traffic."
}
echo "Restore complete!"
