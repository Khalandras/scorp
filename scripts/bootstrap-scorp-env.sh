#!/usr/bin/env bash
# Alias : bootstrap .env apps/web-scorp
exec "$(cd "$(dirname "$0")" && pwd)/bootstrap-kingston-env.sh" "$@"