#!/usr/bin/env bash
# Verrou maintenance + notifs Discord deploy (2 messages max).
set -euo pipefail

MAINTENANCE_LOCK="/var/tmp/khalandras-maintenance.lock"
_MAINTENANCE_STARTED_AT=""

_deploy_root() {
  echo "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
}

maintenance_begin() {
  local product="$1"
  local sha="${2:-unknown}"
  _MAINTENANCE_STARTED_AT="$SECONDS"
  printf '%s\n%s\n%s\n' "$product" "$sha" "$(date -Iseconds)" >"$MAINTENANCE_LOCK"

  bash "$(_deploy_root)/scripts/discord/post-embed.sh" \
    --kind maintenance-start \
    --product "$product" \
    --sha "$sha" \
    --description "Deploy ${product} en cours. Bascule blue/green sans coupure prévue." \
    2>/dev/null || true
}

maintenance_end_success() {
  local product="$1"
  local sha="${2:-unknown}"
  local details="${3:-}"
  local elapsed=""
  if [[ -n "$_MAINTENANCE_STARTED_AT" ]]; then
    elapsed="$((SECONDS - _MAINTENANCE_STARTED_AT))s"
  fi
  local body="Site disponible."
  if [[ -n "$details" ]]; then
    body="$details"
  fi
  if [[ -n "$elapsed" ]]; then
    body="${body}

Durée deploy : ${elapsed}"
  fi

  bash "$(_deploy_root)/scripts/discord/post-embed.sh" \
    --kind maintenance-end \
    --product "$product" \
    --sha "$sha" \
    --description "$body" \
    2>/dev/null || true
  rm -f "$MAINTENANCE_LOCK"
}

maintenance_end_failure() {
  local product="$1"
  local sha="${2:-unknown}"
  local reason="${3:-Deploy échoué}"

  bash "$(_deploy_root)/scripts/discord/post-embed.sh" \
    --kind maintenance-fail \
    --product "$product" \
    --sha "$sha" \
    --description "$reason" \
    2>/dev/null || true
  rm -f "$MAINTENANCE_LOCK"
}

maintenance_is_active() {
  [[ -f "$MAINTENANCE_LOCK" ]]
}
