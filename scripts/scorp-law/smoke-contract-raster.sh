#!/usr/bin/env bash
# Smoke optionnel : HTML minimal → JPEG. WARN seulement, ne bloque pas le deploy.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web-scorp"
DEFAULT_PW="/var/lib/khalandras/playwright-browsers"
if [[ -z "${PLAYWRIGHT_BROWSERS_PATH:-}" ]] || [[ "$PLAYWRIGHT_BROWSERS_PATH" == *cursor-sandbox* ]]; then
  export PLAYWRIGHT_BROWSERS_PATH="$DEFAULT_PW"
fi

if ! command -v npx >/dev/null 2>&1; then
  echo "WARN: smoke-contract-raster — npx absent" >&2
  exit 0
fi

(cd "$APP" && npx tsx -e "
import { htmlToContractJpegPages } from './src/lib/contracts/render-raster.ts';
const html = '<!DOCTYPE html><html><body><h1>smoke</h1></body></html>';
void (async () => {
  const r = await htmlToContractJpegPages(html);
  if (!r?.pageCount) {
    console.error('WARN: smoke-contract-raster — raster vide (Chromium ou pdftoppm ?)');
    process.exit(0);
  }
  console.log('smoke-contract-raster OK', r.pageCount, 'page(s)');
})();
") || echo "WARN: smoke-contract-raster — échec exécution" >&2

exit 0