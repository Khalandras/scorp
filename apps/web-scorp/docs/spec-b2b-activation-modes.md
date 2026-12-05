# B2B · modes d'activation

## Modes

- `CO_PRESENT_ATTEST` : activation par le dirigeant A avec attestation de présence de B.
- `CO_PRESENT_DUAL` : A lance, B confirme (`PENDING_DUAL_SIGNATURE` puis `ACTIVE`).
- `ASYNC` : envoi, acceptation B, visa cabinet si `cabinetVisaPolicy = REQUIRED_BEFORE_ACTIVE`.

L'UI ne propose aucun mode par défaut à la création : l'utilisateur doit choisir avant le premier enregistrement (erreur serveur `activation_mode_required` sinon).

## Visa

- `NONE` : pas de visa (modes signature sur place).
- `OPTIONAL_AFTER` : bouton « Demander un visa » une fois `ACTIVE`.
- `REQUIRED_BEFORE_ACTIVE` : défaut appliqué quand le mode `ASYNC` est choisi.

## Lignes

Types dans `selectedOfferingsJson` : `money`, `in_kind_quota`, `discount`, `custom_article`. Articles libres dans `customArticlesJson`.

## Livrables

Post `ACTIVE`, `POST /api/portal/b2b/agreements/:id/regenerate-deliverables` génère JPEG/PDF stockés sous `b2b/{id}/`.