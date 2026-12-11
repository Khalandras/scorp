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

## Contribution client (lien public)

- Token sur `ProcedureAct`, page `/a/contribute/[token]`, cartographie `clientContribute` + `audience` dans `catalog.json`.
- Fermeture manuelle « Contribution client » côté staff ; merge whitelist sur `paramsJson`.

## Correctifs UX (post-lot 7)

- Création acte : `isRedirectError` sur la redirection succès.
- Aperçu client synchrone via `legal-act-render-core`, visa rafraîchi côté serveur si modules changent.
- Champs `clientDisplayName` / `attorneyName`, destinataire unique, cadrage preview `top left`.

## Livraison Git / deploy

Hors exécution automatique : commit Lot 7 séparé du commit Cortex local `544c183`, puis push et `product.sh scorp` sur validation titulaire.