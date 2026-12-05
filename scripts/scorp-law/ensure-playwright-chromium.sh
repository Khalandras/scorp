#!/usr/bin/env bash
# Binaires Chromium Playwright pour la regen contrats (service systemd).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web-scorp"
DEFAULT_PW="/var/lib/khalandras/playwright-browsers"
if [[ -z "${PLAYWRIGHT_BROWSERS_PATH:-}" ]] || [[ "$PLAYWRIGHT_BROWSERS_PATH" == *cursor-sandbox* ]]; then
  export PLAYWRIGHT_BROWSERS_PATH="$DEFAULT_PW"
fi

mkdir -p "$PLAYWRIGHT_BROWSERS_PATH"

if ! command -v npx >/dev/null 2>&1; then
  echo "ERREUR: npx absent (ensure-playwright-chromium)" >&2
  exit 1
fi

(cd "$APP" && npx playwright install chromium)

if [[ "$(id -u)" -eq 0 ]] && command -v apt-get >/dev/null 2>&1; then
  if ! dpkg -s poppler-utils >/dev/null 2>&1; then
    echo "WARN: poppler-utils absent (pdftoppm). apt-get install -y poppler-utils" >&2
  fi
  (cd "$APP" && npx playwright install-deps chromium) 2>/dev/null || \
    echo "WARN: playwright install-deps a échoué (libs système manquantes ?)" >&2
fi

if ! find "$PLAYWRIGHT_BROWSERS_PATH" -name 'chrome-headless-shell' -o -name 'chrome' 2>/dev/null | head -1 | grep -q .; then
  echo "ERREUR: Chromium Playwright introuvable sous $PLAYWRIGHT_BROWSERS_PATH" >&2
  exit 1
fi

echo "ensure-playwright-chromium OK ($PLAYWRIGHT_BROWSERS_PATH)"