#!/usr/bin/env bash
# Prépare apps/web-scorp puis crée un tarball release blue/green.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web-scorp"
SHA="${1:-$(git -C "$ROOT" rev-parse --short HEAD)}"
OUT="${2:-$ROOT/scorp-standalone-${SHA}.tar.gz}"

cd "$ROOT"
npm ci --ignore-scripts
cd "$APP"
npx prisma generate --schema=../../packages/db-scorp/prisma/schema.prisma
npm run build
node scripts/prepare-standalone.mjs

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/standalone/apps/web-scorp/.next"
cp -a "$APP/.next/standalone/"* "$stage/standalone/"
cp -a "$APP/.next/static" "$stage/standalone/apps/web-scorp/.next/"
cp -a "$APP/public" "$stage/public"

tar -czf "$OUT" -C "$stage" standalone public
echo "Packagé: $OUT"