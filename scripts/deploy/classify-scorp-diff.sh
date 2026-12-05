#!/usr/bin/env bash
# Classe un diff git pour le deploy scorp : content_only | migrate | full | none
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

if [[ $# -ge 2 ]]; then
  FROM="$1"
  TO="$2"
  RANGE="$FROM..$TO"
elif [[ $# -eq 1 ]]; then
  RANGE="$1"
else
  RANGE="HEAD^..HEAD"
fi

mapfile -t FILES < <(git diff --name-only "$RANGE" 2>/dev/null || true)
if [[ ${#FILES[@]} -eq 0 ]]; then
  echo "none"
  exit 0
fi

has_scorp=0
only_content=1
has_code=0
has_migrate=0

for f in "${FILES[@]}"; do
  [[ -z "$f" ]] && continue
  case "$f" in
    content/scorp-law/*)
      has_scorp=1
      ;;
    packages/db-scorp/prisma/migrations/*)
      has_scorp=1
      has_migrate=1
      has_code=1
      only_content=0
      ;;
    apps/web-scorp/*|packages/db-scorp/*|scripts/scorp-law/*|scripts/bootstrap-scorp-env.sh|scripts/setup-scorp-systemd.sh)
      has_scorp=1
      has_code=1
      only_content=0
      ;;
    scripts/deploy/host-blue-green.sh|scripts/deploy/product.sh|scripts/deploy/ci-deploy-host.sh|scripts/deploy/classify-scorp-diff.sh|scripts/deploy/package-scorp-standalone.sh|scripts/deploy/scorp*.sh)
      has_scorp=1
      has_code=1
      only_content=0
      ;;
    *)
      ;;
  esac
done

if [[ "$has_scorp" -eq 0 ]]; then
  echo "none"
  exit 0
fi

if [[ "$only_content" -eq 1 && "$has_code" -eq 0 && "$has_migrate" -eq 0 ]]; then
  echo "content_only"
  exit 0
fi

if [[ "$has_migrate" -eq 1 ]]; then
  echo "migrate"
  exit 0
fi

echo "full"