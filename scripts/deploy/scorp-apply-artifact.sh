#!/usr/bin/env bash
# Extrait un tarball standalone scorp vers le slot release blue/green.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

ARTIFACT="${1:-${KHALANDRAS_SCORP_ARTIFACT:-}}"
SLOT="${2:-${KHALANDRAS_SCORP_RELEASE_SLOT:-}}"
RELEASE_BASE="${KHALANDRAS_RELEASE_BASE:-/var/lib/khalandras/releases/scorp}"

if [[ -z "$ARTIFACT" || ! -f "$ARTIFACT" ]]; then
  echo "Usage: scorp-apply-artifact.sh <tarball> [slot]" >&2
  echo "Ou KHALANDRAS_SCORP_ARTIFACT=<path>" >&2
  exit 1
fi

if [[ -z "$SLOT" ]]; then
  echo "ERREUR: slot release requis (KHALANDRAS_SCORP_RELEASE_SLOT)" >&2
  exit 1
fi

dest="$RELEASE_BASE/$SLOT"
mkdir -p "$dest"
rm -rf "$dest/standalone" "$dest/public"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
tar -xzf "$ARTIFACT" -C "$tmp"

if [[ -d "$tmp/standalone" ]]; then
  cp -a "$tmp/standalone" "$dest/"
elif [[ -f "$tmp/apps/web-scorp/server.js" ]]; then
  mkdir -p "$dest/standalone"
  cp -a "$tmp"/* "$dest/standalone/"
else
  echo "ERREUR: tarball standalone scorp invalide" >&2
  exit 1
fi

if [[ -d "$tmp/public" ]]; then
  cp -a "$tmp/public" "$dest/"
fi

if [[ -d "$tmp/standalone/apps/web-scorp/.next/static" ]]; then
  : # déjà dans standalone
elif [[ -d "$tmp/static" ]]; then
  mkdir -p "$dest/standalone/apps/web-scorp/.next"
  cp -a "$tmp/static" "$dest/standalone/apps/web-scorp/.next/"
fi

date -u +"%Y-%m-%dT%H:%M:%SZ" >"$dest/deployed-at.iso"
echo "Artifact appliqué → $dest"