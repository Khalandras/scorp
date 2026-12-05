#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
export GIT_COMMIT="${GIT_COMMIT:-sha-$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo development)}"

# shellcheck source=lib.sh
source "$ROOT/scripts/deploy/lib.sh"
# shellcheck source=maintenance-lib.sh
source "$ROOT/scripts/deploy/maintenance-lib.sh"

PRODUCT="${1:-nox}"
shift || true

SKIP_TESTS=false
SKIP_SCORP_MIGRATIONS=false
WEB_ONLY=false
WORKER_ONLY=false
SKIP_WORKER_BUILD=false
SKIP_WORKER_BUILD_SET=false
SYNC_PIN_ONLY=false
USE_PULL=false
LOCAL_BUILD=false
PREFLIGHT_BUILD=false

usage() {
  cat >&2 <<EOF
Usage: product.sh <nox|vox|guildhub|scorp|culte|wirepot> [options]

Options:
  --skip-tests           Ignore les tests avant deploy
  --skip-scorp-migrations Pas de prisma migrate deploy db-scorp (scorp)
  --web-only             Deploy web seulement
  --worker-only          Recreate worker seulement (pas de web)
  --skip-worker-build    Recreate worker sans build/pull image
  --sync-pin-only        NÖX : resync pin Discord uniquement
  --pull                 Pull image GHCR (docker-compose.prod.yml)
  --local-build          Build Docker local (ignore KHALANDRAS_IMAGE_TAG)
  --preflight-build      turbo build app avant Docker (fail fast TS)
  --no-blue-green        Recreate classique (coupure sur scorp/culte)
  --content-only         scorp : contenu scorp-law sans rebuild
  --skip-raster-smoke    scorp : pas de smoke Playwright raster au build host
EOF
}

USE_BLUE_GREEN=true
CONTENT_ONLY=false
SKIP_RASTER_SMOKE=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-tests)
      SKIP_TESTS=true
      shift
      ;;
    --skip-scorp-migrations)
      SKIP_SCORP_MIGRATIONS=true
      shift
      ;;
    --web-only)
      WEB_ONLY=true
      shift
      ;;
    --worker-only)
      WORKER_ONLY=true
      shift
      ;;
    --skip-worker-build)
      SKIP_WORKER_BUILD=true
      SKIP_WORKER_BUILD_SET=true
      shift
      ;;
    --sync-pin-only)
      SYNC_PIN_ONLY=true
      shift
      ;;
    --pull)
      USE_PULL=true
      shift
      ;;
    --local-build)
      LOCAL_BUILD=true
      shift
      ;;
    --preflight-build)
      PREFLIGHT_BUILD=true
      shift
      ;;
    --no-blue-green)
      USE_BLUE_GREEN=false
      shift
      ;;
    --content-only)
      CONTENT_ONLY=true
      shift
      ;;
    --skip-raster-smoke)
      SKIP_RASTER_SMOKE=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Option inconnue: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if [[ "${DEPLOY_SKIP_TESTS:-}" == "1" || "${DEPLOY_SKIP_TESTS:-}" == "true" ]]; then
  SKIP_TESTS=true
fi

declare -A WEB_SERVICE=([nox]=web-nox [vox]=web-vox [guildhub]=web-guildhub [scorp]=web-scorp [culte]=web-culte [wirepot]=web-wirepot)
declare -A WORKER_SERVICE=([nox]=worker-nox [vox]=worker-vox [guildhub]="" [scorp]="" [culte]="" [wirepot]="")
declare -A WEB_APP=([nox]=web-nox [vox]=web-vox [guildhub]=web-guildhub [scorp]=web-scorp [culte]=web-culte [wirepot]=web-wirepot)
declare -A SMOKE_PORT=([nox]=3002 [vox]=3003 [guildhub]=3004 [scorp]=3007 [culte]=3008 [wirepot]=3009)
declare -A SMOKE_HOST=([nox]=nox.khalandras.eu [vox]=vox.khalandras.eu [guildhub]=guildhub.khalandras.eu [scorp]=scorp.khalandras.eu [culte]=culte.khalandras.eu [wirepot]=wirepot.khalandras.eu)

WEB="${WEB_SERVICE[$PRODUCT]:?Produit inconnu: $PRODUCT}"
APP="${WEB_APP[$PRODUCT]}"
WORKER="${WORKER_SERVICE[$PRODUCT]:-}"

LOCK_FILE="/tmp/khalandras-deploy.lock"

preflight_deploy() {
  if [[ -f "$LOCK_FILE" ]]; then
    local holder
    holder="$(cat "$LOCK_FILE" 2>/dev/null || true)"
    if [[ -n "$holder" ]] && kill -0 "$holder" 2>/dev/null; then
      echo "Deploy déjà en cours (PID $holder)." >&2
      echo "Attends la fin ou: bash scripts/deploy/cleanup-stale.sh" >&2
      exit 1
    fi
    rm -f "$LOCK_FILE"
  fi
  echo "$$" >"$LOCK_FILE"
  trap 'rm -f "$LOCK_FILE"' EXIT
}

run_deploy_tests() {
  local app_dir="$1"
  local optional="${2:-false}"
  local timeout_sec="${DEPLOY_TEST_TIMEOUT:-300}"

  if [[ "$SKIP_TESTS" == true ]]; then
    echo "Tests deploy ignorés (--skip-tests ou DEPLOY_SKIP_TESTS)"
    return 0
  fi

  echo "Tests deploy (timeout ${timeout_sec}s) dans ${app_dir}..."
  set +e
  timeout "$timeout_sec" bash -lc "cd '$app_dir' && npm run test"
  local code=$?
  set -e

  if [[ $code -eq 0 ]]; then
    echo "Tests deploy OK"
    return 0
  fi
  if [[ $code -eq 124 ]]; then
    echo "Tests deploy timeout après ${timeout_sec}s." >&2
    echo "Lance les tests ciblés à la main, puis redeploy avec --skip-tests." >&2
    exit 124
  fi
  if [[ "$optional" == true ]]; then
    echo "Tests deploy échoués (optionnels pour $PRODUCT), suite du deploy."
    return 0
  fi
  exit "$code"
}

run_sync_pin() {
  local portal_enabled=""
  if [[ -f "$ROOT/apps/web/.env" ]]; then
    portal_enabled="$(grep '^KHALANDRAS_GUILD_PORTAL_ENABLED=' "$ROOT/apps/web/.env" 2>/dev/null | cut -d= -f2- | tr -d '[:space:]' || true)"
  fi
  if [[ "$portal_enabled" != "true" && "$portal_enabled" != "1" && "$portal_enabled" != "yes" ]]; then
    echo "=== Pin intentions ignoré (portail guilde off) ==="
    return 0
  fi
  echo "=== Resync pin intentions Discord (code courant) ==="
  (cd "$ROOT/apps/web" && npx tsx --env-file=.env scripts/sync-season-intent-pin.ts) \
    || echo "Resync pin ignoré (DISCORD_GUILD_ID ou token manquant dans apps/web/.env)"
}

preflight_deploy

if [[ "$SYNC_PIN_ONLY" == true ]]; then
  if [[ "$PRODUCT" != "nox" ]]; then
    echo "--sync-pin-only est réservé à NÖX." >&2
    exit 1
  fi
  run_sync_pin
  echo "Sync pin terminé."
  exit 0
fi

if [[ "$WEB_ONLY" == true && "$WORKER_ONLY" == true ]]; then
  echo "Incompatible: --web-only et --worker-only." >&2
  exit 1
fi

PULL_MODE="$(resolve_pull_mode "$USE_PULL" "$LOCAL_BUILD")"
if [[ "$PULL_MODE" == true ]]; then
  deploy_prepare_pull
fi
if [[ "$PULL_MODE" == true ]]; then
  echo "Mode image: pull GHCR (tag $(image_tag_label))"
elif [[ "$LOCAL_BUILD" == true ]]; then
  load_1m="$(awk '{print $1}' /proc/loadavg)"
  if awk -v l="$load_1m" 'BEGIN { exit !(l+0 >= 6) }'; then
    echo "Refus --local-build : load 1m=${load_1m} (>= 6). Attends ou utilise --pull GHCR." >&2
    exit 1
  fi
  echo "Mode image: build local (--local-build)"
else
  echo "Mode image: build local (pas de KHALANDRAS_IMAGE_TAG)"
fi

if [[ "$SKIP_WORKER_BUILD_SET" == false && -n "$WORKER" ]]; then
  if [[ "$LOCAL_BUILD" == true ]] && worker_deps_changed; then
    SKIP_WORKER_BUILD=false
    echo "Auto: rebuild worker (deps/schema touchés)"
  elif worker_src_only_change "$PRODUCT" && ! worker_deps_changed; then
    SKIP_WORKER_BUILD=true
    echo "Auto: skip worker build (src/produit seulement, bind-mount)"
  fi
fi

echo "=== Deploy $PRODUCT ($WEB) ==="

DEPLOY_SHA="$(git -C "$ROOT" rev-parse --short=7 HEAD 2>/dev/null || echo unknown)"
MAINTENANCE_WEB=false
if [[ "$WORKER_ONLY" != true && "$SYNC_PIN_ONLY" != true ]]; then
  MAINTENANCE_WEB=true
  maintenance_begin "$PRODUCT" "$DEPLOY_SHA"
  trap 'maintenance_end_failure "$PRODUCT" "$DEPLOY_SHA" "Deploy interrompu"; rm -f "$LOCK_FILE"' ERR
fi

deploy_web_nox_blue_green() {
  local pull_flag="" local_flag=""
  [[ "$PULL_MODE" == true ]] && pull_flag="--pull"
  [[ "$LOCAL_BUILD" == true ]] && local_flag="--local-build"
  bash "$ROOT/scripts/deploy/nox-blue-green.sh" $pull_flag $local_flag
}

deploy_web_standard() {
  if [[ "$PULL_MODE" == true ]]; then
    compose_deploy true pull "$WEB" || { echo "ERREUR: pull $WEB échoué." >&2; exit 1; }
  else
    compose_deploy false build "$WEB" || { echo "ERREUR: build $WEB échoué." >&2; exit 1; }
  fi
  compose_deploy "$PULL_MODE" up -d --no-deps --force-recreate ${PULL_MODE:+--no-build} "$WEB"
}

# S·CORP. : Next standalone sur l'hôte (port 3007), pas le conteneur compose.
deploy_web_scorp_host() {
  echo "S·CORP.: build standalone + systemd"
  if [[ -f "$ROOT/scripts/bootstrap-scorp-env.sh" ]]; then
    bash "$ROOT/scripts/bootstrap-scorp-env.sh" || true
  elif [[ -f "$ROOT/scripts/bootstrap-kingston-env.sh" ]]; then
    bash "$ROOT/scripts/bootstrap-kingston-env.sh" || true
  fi
  (cd "$ROOT/apps/web-scorp" && npm run build)
  local server="$ROOT/apps/web-scorp/.next/standalone/apps/web-scorp/server.js"
  if [[ ! -f "$server" ]]; then
    echo "ERREUR: build standalone S·CORP. manquant ($server)." >&2
    exit 1
  fi
  if [[ -f /etc/systemd/system/khalandras-web-scorp.service ]]; then
    systemctl restart khalandras-web-scorp.service
    for _ in $(seq 1 15); do
      if curl -fsS -o /dev/null -H "Host: scorp.khalandras.eu" "http://127.0.0.1:3007/"; then
        echo "S·CORP. écoute sur :3007"
        if [[ -x "$ROOT/scripts/scorp-law/smoke-oauth-redirect.sh" ]]; then
          bash "$ROOT/scripts/scorp-law/smoke-oauth-redirect.sh" || \
            echo "WARN: smoke OAuth redirect Kingston (vérifiez redirect Discord Developer Portal)." >&2
        fi
        if [[ -x "$ROOT/scripts/scorp-law/smoke-ledger-routes.sh" ]]; then
          bash "$ROOT/scripts/scorp-law/smoke-ledger-routes.sh" || \
            echo "WARN: smoke routes Grand Livre (build ou middleware)." >&2
        fi
        if [[ -f "$ROOT/apps/web-scorp/.env" ]]; then
          if (cd "$ROOT/apps/web-scorp" && npx tsx --env-file=.env ../../scripts/scorp-law/ensure-ceo-ledger-access.ts); then
            true
          else
            (cd "$ROOT/apps/web-scorp" && npx tsx --env-file=.env ../../scripts/scorp-law/ensure-staff-ledger-access.ts) || \
              echo "WARN: ensure ledgerAccess staff (voir CEO_DISCORD_IDS)." >&2
          fi
        fi
        return 0
      fi
      sleep 1
    done
    echo "WARN: S·CORP. redémarré mais HTTP pas encore OK (voir journalctl -u khalandras-web-scorp)." >&2
  else
    bash "$ROOT/scripts/setup-scorp-systemd.sh"
  fi
}

deploy_web_wirepot_host() {
  echo "Wirepot: build standalone + systemd"
  bash "$ROOT/scripts/bootstrap-wirepot-env.sh" || true
  (cd "$ROOT/apps/web-wirepot" && npm run build)
  local server="$ROOT/apps/web-wirepot/.next/standalone/apps/web-wirepot/server.js"
  if [[ ! -f "$server" ]]; then
    echo "ERREUR: build standalone Wirepot manquant ($server)." >&2
    exit 1
  fi
  if [[ -f /etc/systemd/system/khalandras-web-wirepot.service ]]; then
    systemctl restart khalandras-web-wirepot.service
    for _ in $(seq 1 15); do
      if curl -fsS -o /dev/null -H "Host: wirepot.khalandras.eu" "http://127.0.0.1:3009/api/health"; then
        echo "Wirepot écoute sur :3009"
        return 0
      fi
      sleep 1
    done
    echo "WARN: Wirepot redémarré mais HTTP pas encore OK (voir journalctl -u khalandras-web-wirepot)." >&2
  else
    bash "$ROOT/scripts/setup-wirepot-systemd.sh"
  fi
}

deploy_web_culte_host() {
  echo "Culte: build standalone + systemd"
  bash "$ROOT/scripts/bootstrap-culte-env.sh" || true
  (cd "$ROOT/apps/web-culte" && npm run build)
  local server="$ROOT/apps/web-culte/.next/standalone/apps/web-culte/server.js"
  if [[ ! -f "$server" ]]; then
    echo "ERREUR: build standalone Culte manquant ($server)." >&2
    exit 1
  fi
  if [[ -f /etc/systemd/system/khalandras-web-culte.service ]]; then
    systemctl restart khalandras-web-culte.service
    for _ in $(seq 1 15); do
      if curl -fsS -o /dev/null -H "Host: culte.khalandras.eu" "http://127.0.0.1:3008/"; then
        echo "Culte écoute sur :3008"
        if [[ -x "$ROOT/scripts/culte/smoke-assets.sh" ]]; then
          bash "$ROOT/scripts/culte/smoke-assets.sh" || \
            echo "WARN: smoke culte assets (voir public/ + prepare-standalone)." >&2
        fi
        return 0
      fi
      sleep 1
    done
    echo "WARN: Culte redémarré mais HTTP pas encore OK (voir journalctl -u khalandras-web-culte)." >&2
  else
    bash "$ROOT/scripts/setup-culte-systemd.sh"
  fi
}

if [[ "$WORKER_ONLY" != true ]]; then
  if [[ "$PRODUCT" == "nox" ]]; then
    run_deploy_tests "$ROOT/apps/web" false
  else
    run_deploy_tests "$ROOT/apps/$APP" true
  fi

  if [[ "$PREFLIGHT_BUILD" == true ]]; then
    echo "Preflight turbo build --filter=$APP..."
    npx turbo run build --filter="$APP"
  fi

  if [[ "$PRODUCT" == "nox" && "$USE_BLUE_GREEN" == true ]]; then
    deploy_web_nox_blue_green
  elif [[ "$PRODUCT" == "scorp" ]]; then
    if [[ "$CONTENT_ONLY" == true ]]; then
      bash "$ROOT/scripts/deploy/scorp-content-only.sh"
    elif [[ "$SKIP_SCORP_MIGRATIONS" != true && -x "$ROOT/scripts/scorp-law/migrate-db-scorp.sh" ]]; then
      bash "$ROOT/scripts/scorp-law/migrate-db-scorp.sh"
    fi
    if [[ "$CONTENT_ONLY" == true ]]; then
      :
    elif [[ "$USE_BLUE_GREEN" == true ]]; then
      export KHALANDRAS_SKIP_RASTER_SMOKE="$([[ "$SKIP_RASTER_SMOKE" == true ]] && echo 1 || echo 0)"
      bash "$ROOT/scripts/deploy/host-blue-green.sh" --product scorp
    else
      echo "WARN: scorp sans blue/green = coupure pendant build/restart. Préférez: product.sh scorp" >&2
      deploy_web_scorp_host
    fi
  elif [[ "$PRODUCT" == "culte" ]]; then
    if [[ "$USE_BLUE_GREEN" == true ]]; then
      bash "$ROOT/scripts/deploy/host-blue-green.sh" --product culte
    else
      deploy_web_culte_host
    fi
  elif [[ "$PRODUCT" == "wirepot" ]]; then
    if [[ "$USE_BLUE_GREEN" == true ]]; then
      bash "$ROOT/scripts/deploy/host-blue-green.sh" --product wirepot
    else
      deploy_web_wirepot_host
    fi
  elif [[ "$USE_BLUE_GREEN" == true ]]; then
    bash "$ROOT/scripts/deploy/web-blue-green.sh" --product "$PRODUCT" \
      ${USE_PULL:+--pull} ${LOCAL_BUILD:+--local-build}
  else
    deploy_web_standard
  fi
fi

if [[ -n "$WORKER" && "$WEB_ONLY" != true ]]; then
  if [[ "$PRODUCT" == "nox" || "$PRODUCT" == "vox" ]]; then
    bash "$ROOT/scripts/deploy/ensure-web-node-modules.sh"
  fi
  if [[ "$SKIP_WORKER_BUILD" == true ]]; then
    echo "Worker $WORKER : recreate sans build/pull"
    compose_deploy "$PULL_MODE" up -d --no-deps --force-recreate ${PULL_MODE:+--no-build} "$WORKER"
  elif [[ "$PULL_MODE" == true ]]; then
    if compose_deploy true pull "$WORKER"; then
      compose_deploy true up -d --no-deps --force-recreate --no-build "$WORKER"
    else
      echo "WARN: pull $WORKER ignoré (GHCR privé?), worker inchangé." >&2
    fi
  else
    compose_deploy false build "$WORKER" || { echo "ERREUR: build $WORKER échoué." >&2; exit 1; }
    compose_deploy false up -d --no-deps --force-recreate "$WORKER"
  fi
fi

if [[ "$WORKER_ONLY" != true ]]; then
  PORT="${SMOKE_PORT[$PRODUCT]}"
  HOST="${SMOKE_HOST[$PRODUCT]}"
  if [[ "$USE_BLUE_GREEN" == true ]]; then
    if [[ "$PRODUCT" == "nox" ]]; then
      PORT="$(cat /var/lib/khalandras/nox-active-port 2>/dev/null || echo 3002)"
    else
      state_id="$PRODUCT"
      if [[ -f "/var/lib/khalandras/${state_id}-active-port" ]]; then
        PORT="$(cat "/var/lib/khalandras/${state_id}-active-port")"
      fi
    fi
  fi
  if [[ "$USE_BLUE_GREEN" == true ]] && [[ -x "$ROOT/scripts/deploy/smoke-live-deploy.sh" ]]; then
    bash "$ROOT/scripts/deploy/smoke-live-deploy.sh" "$HOST" "$PORT" || \
      echo "WARN: smoke live-deploy version" >&2
  fi
  SMOKE_DETAILS=""
  if curl -fsS -o /dev/null -H "Host: $HOST" "http://127.0.0.1:${PORT}/vitrine"; then
    SMOKE_DETAILS="vitrine OK"
  elif curl -fsS -o /dev/null -H "Host: $HOST" "http://127.0.0.1:${PORT}/api/health"; then
    SMOKE_DETAILS="health OK"
  elif curl -fsS -o /dev/null -H "Host: $HOST" "http://127.0.0.1:${PORT}/"; then
    SMOKE_DETAILS="home OK"
  else
    SMOKE_DETAILS="smoke HTTP en attente"
    echo "Smoke HTTP skipped (service may still be starting)"
  fi
  if [[ "$PRODUCT" == "nox" ]]; then
    if curl -fsS -o /dev/null -H "Host: $HOST" "http://127.0.0.1:${PORT}/api/nox/progress"; then
      SMOKE_DETAILS="${SMOKE_DETAILS} · progress API OK"
    fi
  fi
  if [[ "$MAINTENANCE_WEB" == true ]]; then
    trap - ERR
    maintenance_end_success "$PRODUCT" "$DEPLOY_SHA" "$SMOKE_DETAILS"
  fi
fi

if [[ "$PRODUCT" == "vox" && "$WORKER_ONLY" != true ]]; then
  echo "=== Regen previews suggestions CRM PENDING ==="
  (cd apps/web && npx tsx --env-file=../../.env scripts/regen-suggestion-previews.ts) \
    || echo "Regen previews skipped (DB ou env indisponible)"
fi

if [[ "$PRODUCT" == "nox" && "$WORKER_ONLY" != true ]]; then
  run_sync_pin
fi

echo "Deploy $PRODUCT terminé."
