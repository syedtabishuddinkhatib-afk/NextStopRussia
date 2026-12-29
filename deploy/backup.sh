#!/usr/bin/env bash
# ==============================================================================
# Authenticated Encrypted Portable Backup Script (AES-256-GCM + scrypt)
# Uses deploy/crypto-backup.mjs — ZERO unauthenticated CBC, zero extra deps!
# Backs up consistent PostgreSQL dump + uploaded media + customer attachments.
# Requires BACKUP_PASSPHRASE (>= 12 chars) in .env or environment.
# ==============================================================================
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
mkdir -p "$BACKUP_DIR"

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
    # Strip matching surrounding quotes
    if [[ "$val" =~ ^\"(.*)\"$ || "$val" =~ ^\'(.*)\'$ ]]; then
      val="${BASH_REMATCH[1]}"
    fi
    export "${key}=${val}"
  done < "$env_file"
}

load_env_safe ".env"

if [[ -z "${BACKUP_PASSPHRASE:-}" || "${BACKUP_PASSPHRASE}" == "REPLACE_WITH_STRONG_BACKUP_PASSPHRASE" ]]; then
  echo "ERROR: Set a strong BACKUP_PASSPHRASE (>=12 chars) in .env before running backup."
  exit 1
fi

DB_NAME="${POSTGRES_DB:-corporate_cms}"
DB_USER="${POSTGRES_USER:-cms_user}"
KEEP_BACKUPS="${KEEP_BACKUPS:-3}"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
chmod 700 "$TMP_DIR"

DB_ENC="$BACKUP_DIR/db-${STAMP}.sql.gz.gcm"
STORAGE_ENC="$BACKUP_DIR/storage-${STAMP}.tar.gz.gcm"
MANIFEST="$BACKUP_DIR/backup-${STAMP}.sha256"

echo "[1/4] Dumping PostgreSQL database ($DB_NAME) consistently..."
docker compose exec -T postgres pg_dump -U "$DB_USER" --clean --if-exists --no-owner "$DB_NAME" \
  | gzip -9 > "$TMP_DIR/db.sql.gz"

echo "[2/4] Archiving uploaded media & itinerary attachments..."
docker compose exec -T app tar -czf - -C /app storage > "$TMP_DIR/storage.tar.gz"

echo "[3/4] Encrypting archives with AES-256-GCM + scrypt..."
node deploy/crypto-backup.mjs encrypt "$TMP_DIR/db.sql.gz" "$DB_ENC"
node deploy/crypto-backup.mjs encrypt "$TMP_DIR/storage.tar.gz" "$STORAGE_ENC"

echo "[4/4] Generating SHA-256 manifest & pruning old local backups (keep last ${KEEP_BACKUPS})..."
(cd "$BACKUP_DIR" && sha256sum "$(basename "$DB_ENC")" "$(basename "$STORAGE_ENC")" > "$(basename "$MANIFEST")")

ls -1t "$BACKUP_DIR"/db-*.sql.gz.gcm 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
ls -1t "$BACKUP_DIR"/storage-*.tar.gz.gcm 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
ls -1t "$BACKUP_DIR"/backup-*.sha256 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f

echo "Authenticated encrypted backup completed:"
ls -lh "$DB_ENC" "$STORAGE_ENC" "$MANIFEST"
echo "OFF-SERVER REMINDER: Download to Windows with deploy/pull-backup-windows.ps1!"
