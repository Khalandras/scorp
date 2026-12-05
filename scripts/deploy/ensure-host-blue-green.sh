#!/usr/bin/env bash
# Vérifie unité standby + map nginx avant deploy systemd blue/green.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PRODUCT_ID="${1:?usage: ensure-host-blue-green.sh <scorp|culte|wirepot>}"

PRODUCTS_JSON="$ROOT/scripts/deploy/products.json"
NGINX_MAP="/var/lib/khalandras/khalandras-upstream-map.conf"

eval "$(
  node - "$PRODUCTS_JSON" "$PRODUCT_ID" <<'NODE'
const fs = require("fs");
const [file, id] = process.argv.slice(2);
const p = JSON.parse(fs.readFileSync(file, "utf8")).products.find((x) => x.id === id);
if (!p || p.deployKind !== "systemd") process.exit(1);
const emit = (k, v) => console.log(`${k}='${String(v).replace(/'/g, "'\\''")}'`);
emit("P_UNIT_B", p.systemdUnitStandby);
emit("P_PORT", p.port);
emit("P_RELEASE", p.releaseName);
NODE
)"

unit_b_path="/etc/systemd/system/${P_UNIT_B}.service"
fixed=false

if [[ ! -f "$unit_b_path" ]]; then
  echo "Unité standby absente (${P_UNIT_B}). Installation blue/green…"
  case "$PRODUCT_ID" in
    scorp) bash "$ROOT/scripts/setup-scorp-systemd.sh" --blue-green-only ;;
    culte) echo "WARN: setup culte B à faire manuellement (unité ${P_UNIT_B})." >&2 ;;
    wirepot) echo "WARN: setup wirepot B à faire manuellement (unité ${P_UNIT_B})." >&2 ;;
    *) echo "Produit inconnu: $PRODUCT_ID" >&2; exit 1 ;;
  esac
  fixed=true
fi

if [[ ! -f "$NGINX_MAP" ]]; then
  echo "Map nginx upstream absente, init…"
  bash "$ROOT/scripts/deploy/web-blue-green.sh" --init-nginx
  fixed=true
fi

STATE_DIR="/var/lib/khalandras"
STATE_FILE="$STATE_DIR/${PRODUCT_ID}-active-port"
if [[ ! -f "$STATE_FILE" ]]; then
  mkdir -p "$STATE_DIR/releases/$P_RELEASE/a" "$STATE_DIR/releases/$P_RELEASE/b"
  echo "$P_PORT" >"$STATE_FILE"
  fixed=true
fi

if [[ "$fixed" == true ]]; then
  echo "Prérequis blue/green ${PRODUCT_ID} prêts."
fi