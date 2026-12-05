#!/usr/bin/env bash
# Interdit les identifiants legacy Seo/seocorp dans le périmètre Scorp (hors allowlist).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

PATTERN='seocorp|SeoCorp|SEO_DATABASE|seoDb|/api/seocorp|web-seocorp|db-seocorp|promote-seocorp'
PATHS=(
  apps/web-scorp/src
  apps/web-scorp/next.config.ts
  packages/db-scorp/src
  packages/db-scorp/prisma
  scripts/scorp-law
  docs/scorp-law-firm
)

ALLOWLIST=(
  'apps/web-scorp/src/lib/scorp-auth-cookies.ts'
  'apps/web-scorp/src/lib/scorp-user-presentation.ts'
  'apps/web-scorp/src/lib/storage/scorp-storage.ts'
  'apps/web-scorp/next.config.ts'
  'packages/site/src/hosts.ts'
)

allow_file() {
  local f="$1"
  for a in "${ALLOWLIST[@]}"; do
    [[ "$f" == *"$a"* ]] && return 0
  done
  [[ "$f" == scripts/scorp-law/guard-no-seo-legacy.sh ]] && return 0
  [[ "$f" == scripts/scorp-law/migrate-postgres-seocorp-to-scorp.sh ]] && return 0
  [[ "$f" == scripts/scorp-law/migrate-scorp-storage-prefix.sh ]] && return 0
  return 1
}

search() {
  if command -v rg >/dev/null 2>&1; then
    rg -n -i "$PATTERN" \
      --glob '!.next/**' --glob '!generated/**' --glob '!node_modules/**' \
      "${PATHS[@]}" 2>/dev/null || true
    return
  fi
  grep -RIn -E "$PATTERN" "${PATHS[@]}" \
    --exclude-dir=.next --exclude-dir=generated --exclude-dir=node_modules 2>/dev/null || true
}

hits=0
while IFS= read -r line; do
  file="${line%%:*}"
  rel="${file#"$ROOT"/}"
  if allow_file "$rel"; then
    continue
  fi
  echo "$line"
  hits=$((hits + 1))
done < <(search)

if [[ "$hits" -gt 0 ]]; then
  echo "guard-no-seo-legacy: $hits occurrence(s) hors allowlist" >&2
  exit 1
fi

echo "guard-no-seo-legacy: OK"