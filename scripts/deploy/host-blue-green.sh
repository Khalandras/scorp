#!/usr/bin/env bash
# Blue/green systemd (scorp, culte) : build sur slot inactif puis flip nginx.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

PRODUCT_ID=""
ROLLBACK=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --product)
      PRODUCT_ID="${2:?}"
      shift 2
      ;;
    --rollback)
      ROLLBACK=true
      shift
      ;;
    *)
      shift
      ;;
  esac
done

[[ -n "$PRODUCT_ID" ]] || { echo "--product requis" >&2; exit 1; }

bash "$ROOT/scripts/deploy/ensure-host-blue-green.sh" "$PRODUCT_ID"

PRODUCTS_JSON="$ROOT/scripts/deploy/products.json"
STATE_DIR="/var/lib/khalandras"
NGINX_MAP_INSTALLED="/var/lib/khalandras/khalandras-upstream-map.conf"

eval "$(
  node - "$PRODUCTS_JSON" "$PRODUCT_ID" <<'NODE'
const fs = require("fs");
const [file, id] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const p = data.products.find((x) => x.id === id || x.deploy === id);
if (!p || p.deployKind !== "systemd") process.exit(1);
const hosts = p.nginxHostnames?.length ? p.nginxHostnames : [p.hostname];
const emit = (k, v) => console.log(`${k}='${String(v).replace(/'/g, "'\\''")}'`);
emit("P_ID", p.id);
emit("P_PORT", p.port);
emit("P_STANDBY", p.standbyPort);
emit("P_HOST", p.hostname);
emit("P_UNIT", p.systemdUnit);
emit("P_UNIT_B", p.systemdUnitStandby);
emit("P_RELEASE", p.releaseName);
emit("P_APP", p.webService);
emit("P_NGINX_HOSTS", [...new Set(hosts)].join(" "));
emit("P_GRACE", data.graceSecondsAfterFlip ?? 1800);
emit("P_SMOKE", p.smokePath || "/");
NODE
)"

STATE_FILE="$STATE_DIR/${P_ID}-active-port"
RELEASE_BASE="$STATE_DIR/releases/$P_RELEASE"

active_port() {
  if [[ -f "$STATE_FILE" ]]; then cat "$STATE_FILE"; else echo "$P_PORT"; fi
}

standby_port() {
  if [[ "$(active_port)" == "$P_PORT" ]]; then echo "$P_STANDBY"; else echo "$P_PORT"; fi
}

active_slot() {
  if [[ "$(active_port)" == "$P_PORT" ]]; then echo "a"; else echo "b"; fi
}

standby_slot() {
  if [[ "$(active_port)" == "$P_PORT" ]]; then echo "b"; else echo "a"; fi
}

write_nginx_hosts() {
  local port="$1"
  local host
  if [[ ! -f "$NGINX_MAP_INSTALLED" ]]; then
    echo "ERREUR: map nginx absente ($NGINX_MAP_INSTALLED). Lancez web-blue-green.sh --init-nginx" >&2
    exit 1
  fi
  for host in $P_NGINX_HOSTS; do
    local host_esc="${host//./\\.}"
    sed -i "s|^[[:space:]]*${host_esc}[[:space:]]\+127\.0\.0\.1:[0-9]*;|    ${host} 127.0.0.1:${port};|" "$NGINX_MAP_INSTALLED"
  done
  if command -v nginx >/dev/null 2>&1; then
    nginx -t && systemctl reload nginx
  fi
  echo "$port" >"$STATE_FILE"
}

sync_release() {
  local slot="$1"
  local dest="$RELEASE_BASE/$slot"
  local app_dir="$ROOT/apps/$P_APP"
  mkdir -p "$dest"
  rm -rf "$dest/standalone"
  mkdir -p "$dest"
  cp -a "$app_dir/.next/standalone" "$dest/"
  if [[ -d "$app_dir/public" ]]; then
    rm -rf "$dest/public"
    cp -a "$app_dir/public" "$dest/"
  fi
  mkdir -p "$dest/standalone/apps/$P_APP/.next"
  if [[ -d "$app_dir/.next/static" ]]; then
    cp -a "$app_dir/.next/static" "$dest/standalone/apps/$P_APP/.next/"
  fi
  date -u +"%Y-%m-%dT%H:%M:%SZ" >"$dest/deployed-at.iso"
}

wait_http() {
  local port="$1"
  local deadline=$((SECONDS + 90))
  while [[ $SECONDS -lt $deadline ]]; do
    if curl -fsS -o /dev/null -H "Host: $P_HOST" "http://127.0.0.1:${port}${P_SMOKE}"; then
      return 0
    fi
    sleep 2
  done
  return 1
}

if [[ "$ROLLBACK" == true ]]; then
  write_nginx_hosts "$(standby_port)"
  exit 0
fi

target_port="$(standby_port)"
target_slot="$(standby_slot)"
if [[ "$(active_port)" == "$P_PORT" ]]; then
  target_unit="$P_UNIT_B"
  old_unit="$P_UNIT"
  old_port="$P_PORT"
else
  target_unit="$P_UNIT"
  old_unit="$P_UNIT_B"
  old_port="$P_STANDBY"
fi

echo "Host blue/green ${P_ID}: build → slot ${target_slot} (port ${target_port})"

APP_DIR="$ROOT/apps/$P_APP"
case "$P_APP" in
  web-scorp)
  if [[ -x "$ROOT/scripts/scorp-law/ensure-playwright-chromium.sh" ]]; then
    PLAYWRIGHT_BROWSERS_PATH=/var/lib/khalandras/playwright-browsers \
      bash "$ROOT/scripts/scorp-law/ensure-playwright-chromium.sh" || {
      echo "ERREUR: Chromium Playwright requis pour les contrats scorp." >&2
      exit 1
    }
  fi
  if [[ -x "$ROOT/scripts/scorp-law/migrate-scorp-media-to-shared.sh" ]]; then
    bash "$ROOT/scripts/scorp-law/migrate-scorp-media-to-shared.sh" || true
  fi
  if [[ -n "${KHALANDRAS_SCORP_ARTIFACT:-}" && -f "${KHALANDRAS_SCORP_ARTIFACT}" ]]; then
    echo "Deploy mode: artifact"
    export KHALANDRAS_RELEASE_BASE="$RELEASE_BASE"
    export KHALANDRAS_SCORP_RELEASE_SLOT="$target_slot"
    bash "$ROOT/scripts/deploy/scorp-apply-artifact.sh" "$KHALANDRAS_SCORP_ARTIFACT" "$target_slot"
  else
    echo "Deploy mode: host_build"
    (cd "$APP_DIR" && npm run build)
    if [[ "${KHALANDRAS_SKIP_RASTER_SMOKE:-0}" != "1" && -x "$ROOT/scripts/scorp-law/smoke-contract-raster.sh" ]]; then
      PLAYWRIGHT_BROWSERS_PATH=/var/lib/khalandras/playwright-browsers \
        bash "$ROOT/scripts/scorp-law/smoke-contract-raster.sh" || true
    fi
    (cd "$APP_DIR" && node scripts/prepare-standalone.mjs)
    sync_release "$target_slot"
  fi
  ;;
  web-culte)
  (cd "$APP_DIR" && npm run build)
  ;;
  web-wirepot)
  (cd "$APP_DIR" && npm run build)
  ;;
  *)
  echo "App systemd inconnue: $P_APP" >&2
  exit 1
  ;;
esac

if [[ "$P_APP" != "web-scorp" || -z "${KHALANDRAS_SCORP_ARTIFACT:-}" || ! -f "${KHALANDRAS_SCORP_ARTIFACT:-}" ]]; then
  if [[ "$P_APP" != "web-scorp" ]]; then
    (cd "$APP_DIR" && node scripts/prepare-standalone.mjs)
    sync_release "$target_slot"
  fi
fi

if systemctl is-active --quiet "$target_unit" 2>/dev/null; then
  systemctl restart "$target_unit"
else
  systemctl start "$target_unit"
fi

if ! wait_http "$target_port"; then
  echo "ERREUR: slot ${target_port} injoignable" >&2
  systemctl stop "$target_unit" 2>/dev/null || true
  exit 1
fi

write_nginx_hosts "$target_port"

GRACE_TOKEN_FILE="$STATE_DIR/${P_ID}-grace-token"
GRACE_TOKEN="$(date -u +%s)-$$"
echo "$GRACE_TOKEN" >"$GRACE_TOKEN_FILE"

nginx_active_port() {
  local host_esc="${P_HOST//./\\.}"
  sed -n "s|^[[:space:]]*${host_esc}[[:space:]]\+127\.0\.0\.1:\([0-9]*\);.*|\1|p" "$NGINX_MAP_INSTALLED" | head -1
}

(
  sleep "$P_GRACE"
  if [[ "$(cat "$GRACE_TOKEN_FILE" 2>/dev/null)" != "$GRACE_TOKEN" ]]; then
    echo "Grace ${P_ID}: token périmé, skip stop ${old_unit}" >&2
    exit 0
  fi
  active_now="$(cat "$STATE_FILE" 2>/dev/null || echo "$target_port")"
  nginx_port="$(nginx_active_port)"
  if [[ -n "$nginx_port" && "$nginx_port" == "$old_port" ]]; then
    echo "Grace ${P_ID}: skip stop ${old_unit} (nginx encore sur ${old_port})" >&2
  elif [[ "$active_now" == "$old_port" ]]; then
    echo "Grace ${P_ID}: skip stop ${old_unit} (état actif ${old_port})" >&2
  else
    systemctl stop "$old_unit" 2>/dev/null || true
  fi
) &

echo "Host blue/green ${P_ID} OK (actif port ${target_port})"

if [[ "$P_ID" == "scorp" ]]; then
  if [[ -x "$ROOT/scripts/scorp-law/smoke-oauth-redirect.sh" ]]; then
    bash "$ROOT/scripts/scorp-law/smoke-oauth-redirect.sh" || \
      echo "WARN: smoke OAuth scorp." >&2
  fi
  if [[ -x "$ROOT/scripts/scorp-law/smoke-ledger-routes.sh" ]]; then
    bash "$ROOT/scripts/scorp-law/smoke-ledger-routes.sh" || \
      echo "WARN: smoke ledger scorp." >&2
  fi
  if [[ -f "$ROOT/apps/web-scorp/.env" ]]; then
  (cd "$ROOT/apps/web-scorp" && npx tsx --env-file=.env ../../scripts/scorp-law/ensure-ceo-ledger-access.ts) 2>/dev/null || \
      (cd "$ROOT/apps/web-scorp" && npx tsx --env-file=.env ../../scripts/scorp-law/ensure-staff-ledger-access.ts) 2>/dev/null || true
  fi
fi