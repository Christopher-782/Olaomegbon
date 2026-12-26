#!/usr/bin/env bash
set -euo pipefail

STORAGE_ROOT="${GALLERY_STORAGE_ROOT:-/var/lib/olaomegbon}"
DB_PATH="${GALLERY_DB_PATH:-$STORAGE_ROOT/gallery.db}"
UPLOAD_DIR="${GALLERY_UPLOAD_DIR:-$STORAGE_ROOT/gallery}"
BACKUP_ROOT="${GALLERY_BACKUP_DIR:-/var/backups/olaomegbon}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="$BACKUP_ROOT/$STAMP"

if ! command -v sqlite3 >/dev/null 2>&1; then
  echo "sqlite3 is required for a safe live database backup." >&2
  exit 1
fi

mkdir -p "$DEST"
sqlite3 "$DB_PATH" ".backup '$DEST/gallery.db'"
tar -czf "$DEST/gallery-images.tar.gz" -C "$UPLOAD_DIR" .

# Keep a small manifest beside each backup.
{
  echo "created_utc=$STAMP"
  echo "database=$DB_PATH"
  echo "uploads=$UPLOAD_DIR"
} > "$DEST/manifest.txt"

# Optional retention: delete dated backup folders older than 30 days.
find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime +30 -exec rm -rf {} +

echo "Gallery backup created at $DEST"
