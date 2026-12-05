#!/usr/bin/env bash
# Copie les objets seocorp/* → scorp/* (R2 et stockage local). Idempotent.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="${SCORP_ENV_FILE:-$ROOT/apps/web-scorp/.env}"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

LOCAL_ROOT="${SCORP_LOCAL_STORAGE_ROOT:-/var/lib/khalandras/scorp-media}"
LEGACY_LOCAL="${SCORP_LEGACY_LOCAL_STORAGE:-/var/lib/khalandras/scorp-media}"

copy_local_tree() {
  local from="$1" to="$2"
  [[ -d "$from" ]] || return 0
  mkdir -p "$to"
  if command -v rsync >/dev/null; then
    rsync -a --ignore-existing "$from/" "$to/"
  else
    cp -an "$from/." "$to/" 2>/dev/null || true
  fi
  echo "local: $from → $to"
}

# Ancien layout : même répertoire ou storage/seocorp dans le cwd dev
copy_local_tree "$LEGACY_LOCAL/seocorp" "$LOCAL_ROOT"
copy_local_tree "$ROOT/apps/web-scorp/storage/seocorp" "$LOCAL_ROOT"

if [[ -n "${R2_ACCOUNT_ID:-}" && -n "${R2_BUCKET_NAME:-}" && -n "${R2_ACCESS_KEY_ID:-}" && -n "${R2_SECRET_ACCESS_KEY:-}" ]]; then
  export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
  export AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
  export AWS_DEFAULT_REGION=auto
  ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
  SRC="s3://${R2_BUCKET_NAME}/seocorp/"
  DST="s3://${R2_BUCKET_NAME}/scorp/"
  if command -v aws >/dev/null; then
    echo "R2: sync $SRC → $DST (sans écraser)"
    aws s3 sync "$SRC" "$DST" --endpoint-url "$ENDPOINT" --only-show-errors || true
  else
    echo "aws CLI absent, skip R2 (installer awscli pour copie cloud)" >&2
  fi
else
  echo "R2 non configuré, skip cloud"
fi

echo "migrate-scorp-storage-prefix: terminé"