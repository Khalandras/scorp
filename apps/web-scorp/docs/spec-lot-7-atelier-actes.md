# Lot 7 · Finition Atelier d'actes

## Périmètre livré

- Catalogue **13 modèles** dont `mise_en_demeure_civile` (phase `civil_contentieux`).
- Métadonnées par acte : `summary`, `guidanceTip`, `articleBadges`.
- Visa des textes hybride : corpus `articles.json` + blocs `legal-acts/civil/*.md`.
- Éditeurs dédiés (chrono, déclaration, PG, plainte 331, incident, signature client).
- Rendu prestige (en-tête, dossier conditionnel, polices `@font-face`, double signature).
- Hub classeur (filtres, recherche, duplication, suppression brouillon).
- Rattachement affaire avec suggest + pré-remplissage PATCH `prefillFromMatter`.
- Polices signature sur `/portal/compte`.

## Règle finalisés (hub)

Un acte est **finalisé** si `status === FINAL` **ou** `sheetPageCount > 0`.

## Livraison Git / deploy

Hors exécution automatique : commit Lot 7 séparé du commit Cortex local `544c183`, puis push et `product.sh scorp` sur validation titulaire.