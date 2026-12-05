#!/usr/bin/env bash
# Vérifie que le redirect_uri Discord généré par Kingston est celui attendu en prod.
set -euo pipefail

HOST="${SMOKE_HOST:-scorp.khalandras.eu}"
EXPECTED_REDIRECT="https://scorp.khalandras.eu/api/auth/callback/discord"
BASE="${SMOKE_BASE_URL:-https://${HOST}}"
BASE="${BASE%/}"
COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"' EXIT

csrf_json="$(curl -sS -c "$COOKIE_JAR" -b "$COOKIE_JAR" "${BASE}/api/auth/csrf")"
csrf="$(printf '%s' "$csrf_json" | python3 -c 'import json,sys; print(json.load(sys.stdin)["csrfToken"])')"

headers="$(mktemp)"
trap 'rm -f "$COOKIE_JAR" "$headers"' EXIT

code="$(curl -sS -o /dev/null -w '%{http_code}' -D "$headers" -c "$COOKIE_JAR" -b "$COOKIE_JAR" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -X POST \
  --data-urlencode "csrfToken=${csrf}" \
  --data-urlencode "callbackUrl=/portal" \
  "${BASE}/api/auth/signin/discord")"

location="$(awk 'tolower($1)=="location:" {print $2}' "$headers" | tr -d '\r' | head -1)"

if [[ ! "$code" =~ ^(302|307)$ ]]; then
  echo "FAIL smoke-oauth: POST signin/discord -> HTTP $code (attendu 302)" >&2
  exit 1
fi

if [[ "$location" != *"discord.com"* ]]; then
  echo "FAIL smoke-oauth: Location ne pointe pas vers Discord: $location" >&2
  exit 1
fi

decoded="$(python3 - <<'PY' "$location" "$EXPECTED_REDIRECT"
import sys, urllib.parse
from urllib.parse import urlparse, parse_qs, unquote

location, expected = sys.argv[1:3]
qs = parse_qs(urlparse(location).query)
redirect = qs.get("redirect_uri", [""])[0]
redirect = unquote(redirect)
if redirect != expected:
    print(f"MISMATCH got={redirect!r} expected={expected!r}")
    sys.exit(1)
print(f"OK redirect_uri={redirect}")
PY
)"

echo "$decoded"
echo "OK smoke-oauth-redirect"