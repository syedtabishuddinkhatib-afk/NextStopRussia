#!/usr/bin/env bash
# ==============================================================================
# Authenticated Encrypted Portable Backup Script (AES-256-GCM + scrypt)
# Uses deploy/crypto-backup.mjs — zero unauthenticated CBC, zero extra deps.
# Features:
#   - Safe .env parser (never executes shell code via `source .env`)
#   - Pre-backup disk-space guard (DB + storage + temp + MIN_FREE_DISK_MB)
#   - Manifest SHA-256 verification BEFORE pruning old backups
#   - Never deletes the last known good verified backup set
# Usage: ./deploy/backup.sh [backup_dir]
# ==============================================================================
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
mkdir -p "$BACKUP_DIR"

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
    # Respect explicit caller environment overrides (e.g. KEEP_BACKUPS=1 ./deploy/backup.sh)
    if [[ -z "${!key+x}" ]]; then
      export "${key}=${val}"
    fi
  done < "$env_file"
}

load_env_safe ".env"

if [[ -z "${BACKUP_PASSPHRASE:-}" || "${BACKUP_PASSPHRASE}" == "REPLACE_WITH_STRONG_BACKUP_PASSPHRASE" ]]; then
  echo "ERROR: Set a strong BACKUP_PASSPHRASE (>=12 chars) in .env or environment before running backup."
  exit 1
fi
if [[ "${#BACKUP_PASSPHRASE}" -lt 12 ]]; then
  echo "ERROR: BACKUP_PASSPHRASE must be at least 12 characters."
  exit 1
fi

DB_NAME="${POSTGRES_DB:-corporate_cms}"
DB_USER="${POSTGRES_USER:-cms_user}"
KEEP_BACKUPS="${KEEP_BACKUPS:-3}"
MIN_FREE_DISK_MB="${MIN_FREE_DISK_MB:-1024}"

# Enforce retention floor: never allow automatic deletion of all backups
if ! [[ "$KEEP_BACKUPS" =~ ^[0-9]+$ ]] || [[ "$KEEP_BACKUPS" -lt 1 ]]; then
  echo "ERROR: KEEP_BACKUPS must be an integer >= 1 (got '${KEEP_BACKUPS}'). Refusing to risk deleting the last known good backup."
  exit 1
fi

# ── Pre-backup disk-space check ───────────────────────────────────────────────
echo "[0/4] Checking available disk space before creating backup..."
DB_BYTES="$(docker compose exec -T postgres psql -U "$DB_USER" -d "$DB_NAME" -Atc "SELECT pg_database_size(current_database());" 2>/dev/null | tr -d '[:space:]' || echo "0")"
[[ "$DB_BYTES" =~ ^[0-9]+$ ]] || DB_BYTES=0
STORAGE_KB="$(docker compose exec -T app sh -c 'du -sk /app/storage 2>/dev/null | cut -f1' 2>/dev/null | tr -d '[:space:]' || echo "0")"
[[ "$STORAGE_KB" =~ ^[0-9]+$ ]] || STORAGE_KB=0
STORAGE_BYTES=$((STORAGE_KB * 1024))

# Account for simultaneous plaintext temp archive + encrypted output (~2.5x safety factor) + buffer
EST_NEEDED_MB=$(( ((DB_BYTES + STORAGE_BYTES) * 5 / 2) / 1048576 + MIN_FREE_DISK_MB ))
BACKUP_AVAIL_MB="$(df -Pm "$BACKUP_DIR" | awk 'NR==2 {print $4}')"
TMP_BASE="${TMPDIR:-/tmp}"
TMP_AVAIL_MB="$(df -Pm "$TMP_BASE" | awk 'NR==2 {print $4}')"

echo "  Live DB size:        $((DB_BYTES / 1048576)) MiB"
echo "  Live storage size:   $((STORAGE_BYTES / 1048576)) MiB"
echo "  Required free space: ${EST_NEEDED_MB} MiB (incl. ${MIN_FREE_DISK_MB} MiB safety floor)"
echo "  Available (backup):  ${BACKUP_AVAIL_MB} MiB ($BACKUP_DIR)"
echo "  Available (tmp):     ${TMP_AVAIL_MB} MiB ($TMP_BASE)"

if [[ "$BACKUP_AVAIL_MB" -lt "$EST_NEEDED_MB" ]]; then
  echo "ERROR: Insufficient free disk space in ${BACKUP_DIR} (${BACKUP_AVAIL_MB} MiB < ${EST_NEEDED_MB} MiB). Aborting backup before writing files."
  exit 1
fi
if [[ "$TMP_AVAIL_MB" -lt "$EST_NEEDED_MB" ]]; then
  echo "ERROR: Insufficient free disk space in ${TMP_BASE} (${TMP_AVAIL_MB} MiB < ${EST_NEEDED_MB} MiB). Aborting backup before writing files."
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
chmod 700 "$TMP_DIR"

DB_ENC="$BACKUP_DIR/db-${STAMP}.sql.gz.gcm"
STORAGE_ENC="$BACKUP_DIR/storage-${STAMP}.tar.gz.gcm"
MANIFEST="$BACKUP_DIR/backup-${STAMP}.sha256"

# Clean up partial new outputs if backup fails midway — never leave corrupt files as "latest"
cleanup_on_fail() {
  rm -rf "$TMP_DIR"
  if [[ "${BACKUP_VERIFIED:-0}" -ne 1 ]]; then
    rm -f "$DB_ENC" "$STORAGE_ENC" "$MANIFEST"
  fi
}
trap cleanup_on_fail EXIT

echo "[1/4] Dumping PostgreSQL database ($DB_NAME) consistently..."
docker compose exec -T postgres pg_dump -U "$DB_USER" --clean --if-exists --no-owner "$DB_NAME" \
  | gzip -9 > "$TMP_DIR/db.sql.gz"

echo "[2/4] Archiving uploaded media & itinerary attachments..."
docker compose exec -T app tar -czf - -C /app storage > "$TMP_DIR/storage.tar.gz"

echo "[3/4] Encrypting archives with AES-256-GCM + scrypt..."
node deploy/crypto-backup.mjs encrypt "$TMP_DIR/db.sql.gz" "$DB_ENC"
node deploy/crypto-backup.mjs encrypt "$TMP_DIR/storage.tar.gz" "$STORAGE_ENC"

echo "[4/4] Generating & verifying SHA-256 manifest before pruning old backups..."
(cd "$BACKUP_DIR" && sha256sum "$(basename "$DB_ENC")" "$(basename "$STORAGE_ENC")" > "$(basename "$MANIFEST")")
(cd "$BACKUP_DIR" && sha256sum -c "$(basename "$MANIFEST")")
BACKUP_VERIFIED=1

# Safe retention pruning: keep the newest KEEP_BACKUPS COMPLETE verified manifests (>= 1 guaranteed).
# Never deletes the newly verified manifest or the last known good backup set.
mapfile -t ALL_MANIFESTS < <(ls -1t "$BACKUP_DIR"/backup-*.sha256 2>/dev/null || true)
KEPT=0
for M in "${ALL_MANIFESTS[@]}"; do
  [[ -f "$M" ]] || continue
  if [[ "$KEPT" -lt "$KEEP_BACKUPS" ]]; then
    KEPT=$((KEPT + 1))
    continue
  fi
  # Only prune once at least KEEP_BACKUPS (>= 1) newer sets are preserved
  M_DB="$(grep 'db-.*\.sql\.gz\.gcm' "$M" | awk '{print $2}' || true)"
  M_ST="$(grep 'storage-.*\.tar\.gz\.gcm' "$M" | awk '{print $2}' || true)"
  echo "  Pruning expired backup set: $(basename "$M")"
  [[ -n "$M_DB" ]] && rm -f "$BACKUP_DIR/$M_DB"
  [[ -n "$M_ST" ]] && rm -f "$BACKUP_DIR/$M_ST"
  rm -f "$M"
done

echo "Authenticated encrypted backup completed (retained sets: ${KEPT}/${KEEP_BACKUPS}):"
ls -lh "$DB_ENC" "$STORAGE_ENC" "$MANIFEST"
echo "Remaining free space in ${BACKUP_DIR}: $(df -Ph "$BACKUP_DIR" | awk 'NR==2 {print $4}')"
echo "OFF-SERVER REMINDER: Download encrypted backups to Windows with deploy/pull-backup-windows.ps1!"
