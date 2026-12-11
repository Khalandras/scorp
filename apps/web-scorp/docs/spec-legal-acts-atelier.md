# Atelier d'actes judiciaires (staff)

## Parcours

1. **Hub** `/portal/tools/legal-acts` : 12 modèles par phase, actes « sous le coude », récents.
2. **Création** `/portal/tools/legal-acts/new?templateKey=…` (+ `matterId`, `clientRecordId`, `chronologieActId` pour déclaration).
3. **Éditeur** split-screen : formulaire + aperçu HTML live (`POST …/preview`), enregistrement brouillon, publication JPEG court Discord.
4. **Affaire** : panneau « Actes et écrits » (vue d'ensemble + onglet pénal compact), CTA bannière « Rédiger un acte ».

## APIs

- `GET/POST /api/portal/legal-acts`
- `GET/PATCH/DELETE /api/portal/legal-acts/[id]`
- `POST …/preview`, `POST …/publish-jpeg`, `GET …/pages/[page]/jpeg`

Accès : staff (`ASSISTANT+` ou modérateur). Acte sans affaire : créateur ou MANAGER+. Acte lié : accès affaire.

## Publication

Chaque publish incrémente `ProcedureActRevision`, écrit les planches storage, passe l'acte en `FINAL`, crée un `MatterExport` `PROCEDURE_ACT` si `matterId`, audit `export.procedure_act`.

## Hors scope v1

Remplacement des exports penal legacy, pièces jointes inbox auto, portail client, PDF A4 séparé, compare révisions, `paramsHash` bandeau non publié.