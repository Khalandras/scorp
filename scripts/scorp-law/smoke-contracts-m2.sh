#!/usr/bin/env bash
# Moteur contrats M2 (validate/assemble/grille) sans session HTTP.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
(cd "$ROOT/apps/web-scorp" && npm run test)
echo "smoke-contracts-m2: OK"