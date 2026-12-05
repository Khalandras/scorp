# Portail · contrats CDI · participation

## Modèle ↔ clause

- `FIXED` : pas de `participationClauseId`, aucune clause `participation_*` dans `clauses[]`.
- `BASE_PLUS_PARTICIPATION` ou `PARTICIPATION_ONLY_CAPPED` : une clause `participation_standard` ou `participation_restaurant` (selon secteur) est synchronisée automatiquement à l'enregistrement et à la finalisation (`syncParticipationClausesInPayload`).

## Édition

Les paramètres de participation (plafond bénéfice, période, commission ventes optionnelle) se modifient dans la section **Rémunération**, pas dans **Options**.

## Validation final

Après normalisation serveur, la finalisation contrôle les champs obligatoires de la clause active et les plafonds numériques du catalogue.