#!/usr/bin/env bash
# Crée le dépôt GitHub (gh auth requis) et pousse main.
set -euo pipefail
cd "$(dirname "$0")/.."
if gh auth status -h github.com >/dev/null 2>&1; then
  gh repo create Khalandras/scorp --private --description "S·CORP. cabinet / ledger" --source=. --remote=origin --push
else
  echo "gh non authentifié. Crée le repo vide sur GitHub puis :" >&2
  echo "  git remote add origin git@github.com:Khalandras/scorp.git" >&2
  echo "  git push -u origin main" >&2
  exit 1
fi