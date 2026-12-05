#!/usr/bin/env bash
# Vérifie corpus Seven WL en base (post seed).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/apps/web-scorp/.env"
JSON="$ROOT/content/scorp-law/legal/seven-wl/articles.json"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "FAIL: $ENV_FILE manquant" >&2
  exit 1
fi

expected="$(python3 -c 'import json; print(len(json.load(open("'"$JSON"'"))))')"
counts="$(cd "$ROOT/apps/web-scorp" && npx tsx --env-file=.env "$ROOT/scripts/scorp-law/smoke-seven-corpus-count.ts")"
count="$(echo "$counts" | sed -n '1p')"
penal="$(echo "$counts" | sed -n '2p')"

if [[ "$count" -lt 100 ]]; then
  echo "FAIL smoke-seven-corpus: count=$count (attendu ~$expected)" >&2
  exit 1
fi

if [[ "$penal" -lt 10 ]]; then
  echo "FAIL smoke-seven-corpus: code pénal=$penal" >&2
  exit 1
fi

echo "OK smoke-seven-corpus (total=$count penal=$penal)"