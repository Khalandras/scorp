#!/usr/bin/env bash
# Vérifie que les routes Grand Livre existent sur le binaire Kingston (port 3007).
set -euo pipefail

HOST="${KINGSTON_SMOKE_HOST:-scorp.khalandras.eu}"
PORT="${KINGSTON_SMOKE_PORT:-3007}"
BASE="http://127.0.0.1:${PORT}"

fail() {
  echo "smoke-ledger-routes: $*" >&2
  exit 1
}

code_ledger="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/ledger" 2>/dev/null || echo 000)"
code_unlock="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/ledger/unlock" 2>/dev/null || echo 000)"
code_graph="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/api/ledger/graph" 2>/dev/null || echo 000)"

# Sans session : middleware renvoie 404 (furtif).
if [[ "$code_ledger" != "404" ]]; then
  fail "/ledger anonyme attendu 404, reçu ${code_ledger}"
fi
if [[ "$code_unlock" != "404" ]]; then
  fail "/ledger/unlock anonyme attendu 404, reçu ${code_unlock}"
fi
if [[ "$code_graph" != "404" ]]; then
  fail "/api/ledger/graph anonyme attendu 404, reçu ${code_graph}"
fi

code_conventions="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/portal/conventions" 2>/dev/null || echo 000)"
code_pub_cdi="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/api/public/contracts/smoke-missing/full.jpg" 2>/dev/null || echo 000)"
code_pub_b2b="$(curl -sS -o /dev/null -w "%{http_code}" -H "Host: ${HOST}" "${BASE}/api/public/b2b/agreements/smoke-missing/full.jpg" 2>/dev/null || echo 000)"

if [[ "$code_conventions" != "404" && "$code_conventions" != "307" && "$code_conventions" != "302" ]]; then
  fail "/portal/conventions anonyme attendu redirect/404, reçu ${code_conventions}"
fi
if [[ "$code_pub_cdi" != "404" ]]; then
  fail "livrabke CDI public inconnu attendu 404, reçu ${code_pub_cdi}"
fi
if [[ "$code_pub_b2b" != "404" ]]; then
  fail "livrable B2B public inconnu attendu 404, reçu ${code_pub_b2b}"
fi

echo "smoke-ledger-routes: OK (ledger=${code_ledger} unlock=${code_unlock} graph=${code_graph} conventions=${code_conventions} host=${HOST})"