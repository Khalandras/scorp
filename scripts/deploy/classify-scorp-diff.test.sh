#!/usr/bin/env bash
# Vérifie que classify-scorp-diff produit une ligne connue sur HEAD^..HEAD
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
mode="$("$ROOT/scripts/deploy/classify-scorp-diff.sh" HEAD^..HEAD)"
case "$mode" in
  content_only|migrate|full|none) echo "classify OK: $mode" ;;
  *) echo "classify invalide: $mode" >&2; exit 1 ;;
esac