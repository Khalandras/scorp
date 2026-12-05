#!/usr/bin/env bash
# Propose le(s) script(s) deploy à partir du diff git (isolation produit).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

BASE="${1:-HEAD}"
if git rev-parse "$BASE^" >/dev/null 2>&1; then
  RANGE="$BASE^..$BASE"
else
  RANGE="HEAD"
fi

mapfile -t FILES < <(git diff --name-only "$RANGE" 2>/dev/null || true)
if [[ ${#FILES[@]} -eq 0 ]]; then
  mapfile -t FILES < <(git diff --name-only HEAD 2>/dev/null || true)
fi

need_platform=0
need_nox=0
need_vox=0
need_guildhub=0
need_scorp=0
need_culte=0
need_wirepot=0

for f in "${FILES[@]}"; do
  case "$f" in
    packages/db/*|apps/web/src/app/api/auth/*|apps/web/src/app/api/discord/*|apps/web/src/app/admin/*|apps/web/src/app/login/*|apps/web-apex/*)
      need_platform=1
      need_vox=1
      ;;
    apps/web-nox/*|apps/web/src/app/\(member\)/nox/*|apps/web/src/app/nox/*|apps/web/src/app/embed/*|apps/web/src/lib/nox/*|apps/web/src/lib/discord/*)
      need_nox=1
      need_platform=1
      ;;
    apps/web-vox/*|apps/web/src/app/vox/*|apps/web/src/app/voice/*|apps/web/src/app/p/*|apps/web/src/app/quote/*|apps/web/src/app/t/*|apps/web/src/lib/crm/*|apps/web/src/lib/vox/*)
      need_vox=1
      ;;
    apps/web-guildhub/*|apps/web/src/app/guildhub/*|apps/web/src/app/\(tenant\)/*|apps/web/src/lib/guild-hub/*)
      need_guildhub=1
      ;;
    apps/web-scorp/*|content/scorp-law/*|packages/db-scorp/*|scripts/scorp-law/*|scripts/bootstrap-scorp-env.sh|scripts/setup-scorp-systemd.sh)
      need_scorp=1
      ;;
    apps/web-culte/*|scripts/culte/*|scripts/setup-culte-systemd.sh)
      need_culte=1
      ;;
    apps/web-wirepot/*|scripts/wirepot/*|scripts/setup-wirepot-systemd.sh)
      need_wirepot=1
      ;;
    packages/site/*|apps/web/src/middleware.ts)
      need_platform=1
      need_nox=1
      need_vox=1
      need_guildhub=1
      ;;
    apps/web/src/lib/*)
      # lib partagée : deploy minimal = produits déjà flaggés ; sinon signaler
      ;;
  esac
done

echo "Fichiers analysés (${#FILES[@]}) :"
printf '  %s\n' "${FILES[@]:-"(aucun diff)"}"
echo ""

SCRIPTS=()
[[ "$need_platform" -eq 1 ]] && SCRIPTS+=("platform.sh")
[[ "$need_nox" -eq 1 ]] && SCRIPTS+=("nox.sh")
[[ "$need_vox" -eq 1 ]] && SCRIPTS+=("vox.sh")
[[ "$need_guildhub" -eq 1 ]] && SCRIPTS+=("guildhub.sh")
[[ "$need_scorp" -eq 1 ]] && SCRIPTS+=("scorp.sh")
[[ "$need_culte" -eq 1 ]] && SCRIPTS+=("culte.sh")
[[ "$need_wirepot" -eq 1 ]] && SCRIPTS+=("wirepot.sh")

if [[ ${#SCRIPTS[@]} -eq 0 ]]; then
  echo "Aucun deploy produit détecté (doc seule, ou chemin non mappé)."
  exit 0
fi

echo "Deploy recommandé (dans cet ordre) :"
for s in "${SCRIPTS[@]}"; do
  echo "  bash scripts/deploy/$s"
done

if [[ ${#SCRIPTS[@]} -gt 1 ]]; then
  echo ""
  echo "Plusieurs produits : ne pas utiliser deploy.sh all sauf demande explicite."
fi
