#!/usr/bin/env bash
# DNS Cloudflare + nginx + certificat pour scorp.khalandras.eu (S·CORP.)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ZONE_NAME="${CLOUDFLARE_ZONE_NAME:-khalandras.eu}"
RECORD_NAME="${CLOUDFLARE_RECORD_NAME:-scorp}"
ORIGIN_IP="${CLOUDFLARE_ORIGIN_IP:-185.216.25.74}"
PROXIED="${CLOUDFLARE_PROXIED:-true}"

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" && -f "$ROOT/.cloudflare-api-token" ]]; then
  CLOUDFLARE_API_TOKEN="$(tr -d '[:space:]' < "$ROOT/.cloudflare-api-token")"
  export CLOUDFLARE_API_TOKEN
fi

cf_api() {
  curl -fsS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" "$@"
}

upsert_dns() {
  if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
    echo "CLOUDFLARE_API_TOKEN absent. Ajoute le token ou $ROOT/.cloudflare-api-token"
    echo "Puis relance: bash scripts/setup-scorp-host.sh"
    return 1
  fi

  local zone_id
  zone_id="$(cf_api "https://api.cloudflare.com/client/v4/zones?name=${ZONE_NAME}" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['result'][0]['id'])")"

  local fqdn="${RECORD_NAME}.${ZONE_NAME}"
  local existing
  existing="$(cf_api "https://api.cloudflare.com/client/v4/zones/${zone_id}/dns_records?name=${fqdn}&type=A" | python3 -c "import sys,json; r=json.load(sys.stdin)['result']; print(r[0]['id'] if r else '')")"

  local proxied_py="true"
  [[ "${PROXIED}" == "true" ]] && proxied_py="True" || proxied_py="False"
  local payload
  payload="$(python3 - <<PY
import json
print(json.dumps({
  "type": "A",
  "name": "${RECORD_NAME}",
  "content": "${ORIGIN_IP}",
  "proxied": ${proxied_py},
  "ttl": 1,
}))
PY
)"

  if [[ -n "$existing" ]]; then
    cf_api -X PUT "https://api.cloudflare.com/client/v4/zones/${zone_id}/dns_records/${existing}" -d "$payload" >/dev/null
    echo "DNS mis à jour: ${fqdn} → ${ORIGIN_IP}"
  else
    cf_api -X POST "https://api.cloudflare.com/client/v4/zones/${zone_id}/dns_records" -d "$payload" >/dev/null
    echo "DNS créé: ${fqdn} → ${ORIGIN_IP}"
  fi
}

echo "== Nginx (scorp + redirects) =="
cp "$ROOT/scripts/nginx/khalandras.eu.ssl.conf" /etc/nginx/conf.d/khalandras.eu.conf
cp "$ROOT/scripts/nginx/khalandras-upstream-map.conf" /var/lib/khalandras/khalandras-upstream-map.conf
nginx -t
systemctl reload nginx

echo "== DNS Cloudflare =="
if upsert_dns; then
  echo "Attente propagation DNS (30s)..."
  sleep 30
elif host -t A "${RECORD_NAME}.${ZONE_NAME}" 1.1.1.1 >/dev/null 2>&1; then
  echo "DNS déjà présent (${RECORD_NAME}.${ZONE_NAME}), suite sans token API."
else
  echo "DNS absent et token API manquant. Ajoute l'enregistrement A dans Cloudflare ou $ROOT/.cloudflare-api-token"
  exit 1
fi

if ! host -t A "${RECORD_NAME}.${ZONE_NAME}" 1.1.1.1 >/dev/null 2>&1; then
  echo "DNS ${RECORD_NAME}.${ZONE_NAME} introuvable sur 1.1.1.1."
  exit 1
fi

echo "== Certificat Let's Encrypt (expand) =="
bash "$ROOT/scripts/expand-ssl-dns-cloudflare.sh"

echo "OK: https://${RECORD_NAME}.${ZONE_NAME}/"
echo "Redirects: kingston + seocorp → scorp."