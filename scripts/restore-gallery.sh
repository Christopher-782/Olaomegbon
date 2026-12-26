#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 /var/backups/olaomegbon/YYYYMMDDTHHMMSSZ" >&2
  exit 1
fi

SOURCE="$1"
STORAGE_ROOT="${GALLERY_STORAGE_ROOT:-/var/lib/olaomegbon}"
DB_PATH="${GALLERY_DB_PATH:-$STORAGE_ROOT/gallery.db}"
UPLOAD_DIR="${GALLERY_UPLOAD_DIR:-$STORAGE_ROOT/gallery}"

[[ -f "$SOURCE/gallery.db" ]] || { echo "Missing $SOURCE/gallery.db" >&2; exit 1; }
[[ -f "$SOURCE/gallery-images.tar.gz" ]] || { echo "Missing $SOURCE/gallery-images.tar.gz" >&2; exit 1; }

mkdir -p "$STORAGE_ROOT" "$UPLOAD_DIR"
cp "$SOURCE/gallery.db" "$DB_PATH"
rm -rf "$UPLOAD_DIR"/*
tar -xzf "$SOURCE/gallery-images.tar.gz" -C "$UPLOAD_DIR"

echo "Gallery restored. Restart the Olaomegbon service before using the admin page."
