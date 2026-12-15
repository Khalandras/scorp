# Livrables JPEG et lien imprimante

## Deux URLs par livrable

- **Imprimante** : `https://<domaine>/api/public/hosted/<hostedAssetId>` (court, sans session).
- **JPEG métier** : routes publiques existantes (`/api/public/contracts/...`, mandat, bordereau, etc.).

Ne jamais donner `/api/portal/...` ni un chemin storage brut (`engagements/...`) à l’imprimante RP.

## Couche lib

- `syncHostedDeliverableAlias` et `resolveDeliverableLinks` dans `src/lib/exports/deliverable-links.ts`.
- Whitelist des `storageKey` enregistrables : `register-hosted-from-storage-key.ts`.
- Si la sync hosted échoue, `printerUrl` retombe sur `publicJpegUrl` (comportement bordereau).

## UI

- Panneau commun : `DeliverableJpegPanel` (copier imprimante + copier JPEG + champ readonly imprimante).

## Checklist nouveau livrable

1. Définir le chemin relatif de stockage (raster) et l’URL JPEG publique métier.
2. Ajouter le motif de chemin dans la whitelist hosted si le fichier doit être imprimable.
3. Après écriture du JPEG, appeler `resolveDeliverableLinks` ou `registerPrinterHostedUrl` et persister l’`hostedAssetId` si le livrable est stable (contrat, mandat, etc.).
4. Brancher `DeliverableJpegPanel` côté portail avec `printerUrl` et `publicJpegUrl`.

## Périmètres actuels

| Zone | Hosted stable | JPEG public |
|------|---------------|-------------|
| Bordereau commis | oui (par export) | API commis inchangée |
| Mandat | `ClientEngagement.hostedAssetId` | `mandat.jpg` |
| CDI FINAL | `hostedAssetIdFiche` / `hostedAssetIdFull` | fiche.jpg / full.jpg |
| B2B ACTIVE | `hostedAssetIdFull` | full.jpg + page `/b/{id}` (pas de PDF) |
| Grille peine | alias par export | sentence-sheets |
| Actes / dossier | selon flux existant | routes publiques dédiées |

## Regénération

- CDI : bouton « Mettre à jour l’image » recrée le raster et resynchronise les alias hosted.
- B2B : `POST .../regenerate-deliverables` après statut ACTIVE.
- Contrats déjà finalisés sans hosted : regen au prochain clic utilisateur (pas de batch obligatoire).