#!/usr/bin/env bash
# ==============================================================================
# Authenticated Encrypted Restore Script (AES-256-GCM + scrypt)
# Verifies SHA-256 manifest AND GCM auth tag BEFORE releasing any plaintext
# or touching PostgreSQL / /app/storage.
# Usage: ./deploy/restore.sh ./backups/backup-STAMP.sha256
# ==============================================================================
set -euo pipefail

MANIFEST="${1:?Provide path to backup-STAMP.sha256}"
BACKUP_DIR="$(dirname "$MANIFEST")"

# Safely read key=value pairs from .env WITHOUT executing shell code (`source .env`
# breaks on unquoted spaces like `INITIAL_ADMIN_NAME=CI Admin` -> exit 127).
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
    export "${key}=${val}"
  done < "$env_file"
}

load_env_safe ".env"

if [[ -z "${BACKUP_PASSPHRASE:-}" ]]; then
  echo "ERROR: BACKUP_PASSPHRASE must be set in .env or environment."
  exit 1
fi

DB_NAME="${POSTGRES_DB:-corporate_cms}"
DB_USER="${POSTGRES_USER:-cms_user}"

echo "[1/5] Verifying SHA-256 manifest checksums..."
(cd "$BACKUP_DIR" && sha256sum -c "$(basename "$MANIFEST")")

DB_ENC="$(grep 'db-.*\.sql\.gz\.gcm' "$MANIFEST" | awk '{print $2}')"
STORAGE_ENC="$(grep 'storage-.*\.tar\.gz\.gcm' "$MANIFEST" | awk '{print $2}')"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
chmod 700 "$TMP_DIR"

echo "[2/5] Authenticating & decrypting both archives to isolated temp dir..."
# If wrong passphrase OR tampered file OR corrupted auth tag, script aborts HERE before touching live DB!
node deploy/crypto-backup.mjs decrypt "$BACKUP_DIR/$DB_ENC" "$TMP_DIR/db.sql.gz"
node deploy/crypto-backup.mjs decrypt "$BACKUP_DIR/$STORAGE_ENC" "$TMP_DIR/storage.tar.gz"

echo "WARNING: Verification passed. This will overwrite database '$DB_NAME' and /app/storage."
read -r -p "Type YES to continue: " CONFIRM
if [[ "$CONFIRM" != "YES" ]]; then
  echo "Aborted. Live database and storage untouched."
  exit 1
fi

echo "[3/5] Restoring PostgreSQL database..."
gunzip -c "$TMP_DIR/db.sql.gz" | docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d "$DB_NAME"

echo "[4/5] Restoring uploaded media & itinerary attachments..."
docker compose exec -T app tar -xzf - -C /app < "$TMP_DIR/storage.tar.gz"

echo "[5/5] Restarting app container..."
docker compose restart app
echo "Restore complete!"
