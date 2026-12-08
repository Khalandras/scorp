#!/usr/bin/env bash
# Vérifie corpus Seven WL en base (post seed, dual édition).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/apps/web-scorp/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "FAIL: $ENV_FILE manquant" >&2
  exit 1
fi

mapfile -t lines < <(cd "$ROOT/apps/web-scorp" && npx tsx --env-file=.env "$ROOT/scripts/scorp-law/smoke-seven-corpus-count.ts")
count="${lines[0]:-0}"
penal="${lines[1]:-0}"
expected="${lines[2]:-0}"

if [[ "$count" -lt 100 ]]; then
  echo "FAIL smoke-seven-corpus: count=$count (attendu >= $expected)" >&2
  exit 1
fi

if [[ "$expected" -gt 0 && "$count" -lt "$expected" ]]; then
  echo "FAIL smoke-seven-corpus: count=$count < expected_json=$expected" >&2
  exit 1
fi

if [[ "$penal" -lt 10 ]]; then
  echo "FAIL smoke-seven-corpus: code pénal=$penal" >&2
  exit 1
fi

for row in "${lines[@]:3}"; do
  key="${row%%$'\t'*}"
  n="${row#*$'\t'}"
  if [[ "$n" -lt 500 ]]; then
    echo "FAIL smoke-seven-corpus: $key count=$n (attendu >= 500)" >&2
    exit 1
  fi
done

echo "OK smoke-seven-corpus (total=$count penal=$penal expected=$expected)"