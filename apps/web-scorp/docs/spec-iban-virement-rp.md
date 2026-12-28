# IBAN et virements (RP San Andreas)

## Format

- IBAN professionnel ou personnel : `LS` + 10 chiffres.
- Stockage normalisé sans espaces (`LS7696599043`).
- Affichage contrat / portail : `LS76 9659 9043`.

## Périmètre produit

| Zone | Champs |
|------|--------|
| Structure employeur | `EmployerOrganization.ibanPro`, `bankAccountHolder` |
| Profil utilisateur (optionnel) | `UserProfile.ibanPersonal` |
| CDI | `employer.ibanPro`, `employee.ibanPersonal` dans `ContractPayload` |
| B2B | `partyAIban`, `partyBIban` dans `paramsJson` |
| Mandats cabinet | `cabinetIban`, `clientIban` dans `EngagementParams` |

Preset cabinet : `content/scorp-law/contracts/presets/scorp-employer.json` (`LS7696599043`).

## Finalisation

- Mode `final` **souple** : pas d'erreur de validation si IBAN absent.
- Si une valeur est renseignée, `parseSaIbanInput` doit passer (format LS).
- Bandeaux d'avertissement UI sur fiche structure, éditeur CDI et mandat.

## PDF / JPEG contrats

- Pas de refonte layout Fibonacci sur les livrables raster.
- Les blocs markdown reçoivent uniquement le texte IBAN (variables `ibanPaymentLine`, `bankingCoordBlock`, `cabinetPaymentLine`, etc.).

## UI Fibonacci (portail)

- Package `packages/design-fibonacci` importé via `apps/web-scorp/src/styles/scorp-fibonacci.css`.
- Tokens motion / radius mappés sur l'échelle fib ; spacing limité aux écrans de rédaction contrats (CDI, B2B, mandat, org, invite salarié).

## Hors scope v1

- Actes judiciaires (mise en demeure IBAN).
- Regénération batch des JPEG FINAL existants.