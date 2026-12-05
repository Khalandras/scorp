#!/usr/bin/env bash
# Copie one-shot : storage contrats des slots release → répertoire partagé.
set -euo pipefail

DEST="${SCORP_LOCAL_STORAGE_ROOT:-/var/lib/khalandras/scorp-media}"
RELEASES="/var/lib/khalandras/releases/scorp"

mkdir -p "$DEST"

if [[ ! -d "$RELEASES" ]]; then
  echo "migrate-scorp-media: aucun répertoire $RELEASES, rien à faire."
  exit 0
fi

for slot in a b; do
  base="$RELEASES/$slot/standalone/apps/web-scorp/storage/scorp"
  if [[ -d "$base" ]]; then
    echo "migrate-scorp-media: cp -an depuis $base"
    cp -an "$base/." "$DEST/" 2>/dev/null || cp -r --no-clobber "$base/." "$DEST/" 2>/dev/null || true
  fi
done

echo "migrate-scorp-media OK → $DEST"