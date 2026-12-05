#!/usr/bin/env bash
# Routes contrats : anonyme → 401 API, 404 page (session requise avant accès).
set -euo pipefail

HOST="${KINGSTON_SMOKE_HOST:-scorp.khalandras.eu}"
PORT="${KINGSTON_SMOKE_PORT:-3007}"
BASE="http://127.0.0.1:${PORT}"

fail() {
  echo "smoke-contracts-routes: $*" >&2
  exit 1
}

code_list="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/api/portal/contracts" 2>/dev/null || echo 000)"
code_page="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/portal/tools/contracts" 2>/dev/null || echo 000)"

if [[ "$code_list" != "401" && "$code_list" != "403" ]]; then
  fail "GET /api/portal/contracts anonyme attendu 401/403, reçu ${code_list}"
fi

if [[ "$code_page" != "307" && "$code_page" != "302" && "$code_page" != "401" && "$code_page" != "404" ]]; then
  fail "/portal/tools/contracts sans session attendu redirect ou 404, reçu ${code_page}"
fi

echo "smoke-contracts-routes: OK (api=${code_list} page=${code_page}, host=${HOST})"
echo "Note M2: après deploy, prisma migrate deploy sur VPS (20260327120000_employer_compensation_profile)."
echo "Smoke manuel: org retail BASE_PLUS → brouillon avec max barème, base et clause participation au PDF."