#!/usr/bin/env bash
# Systemd S·CORP. : slot A (3007) + slot B (3017) pour blue/green.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BLUE_GREEN_ONLY=false
SKIP_HTTP_WAIT=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --blue-green-only)
      BLUE_GREEN_ONLY=true
      shift
      ;;
    --skip-http-wait)
      SKIP_HTTP_WAIT=true
      shift
      ;;
    *)
      shift
      ;;
  esac
done

UNIT_A_SRC="$ROOT/scripts/systemd/khalandras-web-scorp.service"
UNIT_B_SRC="$ROOT/scripts/systemd/khalandras-web-scorp-b.service"
SERVE="$ROOT/scripts/scorp-law/web-scorp-serve.sh"

chmod +x "$SERVE"
install -m 644 "$UNIT_A_SRC" /etc/systemd/system/khalandras-web-scorp.service
install -m 644 "$UNIT_B_SRC" /etc/systemd/system/khalandras-web-scorp-b.service
systemctl daemon-reload
systemctl enable khalandras-web-scorp.service khalandras-web-scorp-b.service

if [[ ! -f /var/lib/khalandras/khalandras-upstream-map.conf ]]; then
  bash "$ROOT/scripts/deploy/web-blue-green.sh" --init-nginx
fi

mkdir -p /var/lib/khalandras/releases/scorp/a /var/lib/khalandras/releases/scorp/b
if [[ ! -f /var/lib/khalandras/scorp-active-port ]]; then
  echo 3007 >/var/lib/khalandras/scorp-active-port
fi

if [[ "$BLUE_GREEN_ONLY" == true ]]; then
  echo "Unités scorp A/B installées (sans restart)."
  exit 0
fi

if [[ ! -f "$ROOT/apps/web-scorp/.next/standalone/apps/web-scorp/server.js" ]]; then
  echo "Build absent. Lancez: cd apps/web-scorp && npm run build" >&2
  exit 1
fi

(cd "$ROOT/apps/web-scorp" && node scripts/prepare-standalone.mjs)
rm -rf /var/lib/khalandras/releases/scorp/a/standalone
cp -a "$ROOT/apps/web-scorp/.next/standalone" /var/lib/khalandras/releases/scorp/a/
if [[ -d "$ROOT/apps/web-scorp/public" ]]; then
  cp -a "$ROOT/apps/web-scorp/public" /var/lib/khalandras/releases/scorp/a/public
fi

systemctl restart khalandras-web-scorp.service
code=000
if [[ "$SKIP_HTTP_WAIT" != true ]]; then
  for _ in $(seq 1 20); do
    sleep 1
    if ! systemctl is-active --quiet khalandras-web-scorp.service; then
      break
    fi
    code="$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: scorp.khalandras.eu' http://127.0.0.1:3007/ 2>/dev/null || echo 000)"
    if [[ "$code" == "200" || "$code" == "307" || "$code" == "308" ]]; then
      break
    fi
  done
fi

if systemctl is-active --quiet khalandras-web-scorp.service; then
  echo "khalandras-web-scorp.service actif (HTTP local ${code:-?})"
  echo "Slot standby: khalandras-web-scorp-b.service (3017), deploy via product.sh scorp"
else
  journalctl -u khalandras-web-scorp.service -n 20 --no-pager
  exit 1
fi