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

Post `ACTIVE`, `POST /api/portal/b2b/agreements/:id/regenerate-deliverables` génère les JPEG stockés sous `b2b/{id}/` (pages + empilé). Aperçu HTML via `/api/portal/b2b/agreements/:id/preview`, lecture publique `/b/{id}`. Pas de PDF pour ce flux.

## Partage brouillon avec la contrepartie

- Champs `counterpartySharedAt` / `counterpartySharedByUserId` sur `InterOrgAgreement`.
- `POST /api/portal/b2b/agreements/:id/share-with-counterparty` : partie A uniquement, statut `DRAFT`.
- La partie B ne peut pas lire le brouillon via API tant que `counterpartySharedAt` est null (leadership B).
- L’envoi ASYNC (`send`) pose aussi `counterpartySharedAt` si absent.
- Log CRM `SYSTEM` sur l’org B à chaque partage ; panneau « Propositions entrantes » sur le dossier structure.

## Self-service patron (2026)

- Partie B : recherche registre (`scope=registry` sur suggest) ou création express `POST /api/portal/b2b/counterparty-orgs` sans rattacher le patron comme CEO de B.
- Défaut wizard : `CO_PRESENT_ATTEST` + `cabinetVisaPolicy` `NONE` ; certification S·CORP. optionnelle (`OPTIONAL_AFTER`).
- Catalogue structure : lignes utilisables sans visa `APPROVED` ; clause S·CORP. injectée dans `customArticlesJson`.
- Activation rapide : `POST .../activate-attest` après enregistrement (patron A, sans compte B).
- Contrat `ACTIVE` : `PATCH` contenu autorisé pour dirigeant A, audit `b2b_agreement_amended`, regen JPEG automatique.
- Duplication : `POST .../agreements/:id/duplicate` (contenu copié, partie B à rechoisir, `?reselectB=1`).
- Co-patron (`CO_OWNER`) : même périmètre B2B que le titulaire sur l’org (liste, création, édition, activation), via membership leadership.