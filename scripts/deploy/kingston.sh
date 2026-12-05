#!/usr/bin/env bash
set -euo pipefail
# Alias infra : redirige vers le produit scorp.
exec "$(dirname "$0")/product.sh" scorp "$@"