# Mandats S·CORP, livrables JPEG et raster CDI (déc. 2026)

## Mandats (`ClientEngagement`)

### Workflow staff

1. Rédiger le brouillon (params JSON).
2. **Générer la révision JPEG** (archive `engagements/{id}/v{n}/…`, distinct de la validation).
3. Optionnel : **Lien lecture patron** (`POST /api/portal/engagements/{id}/preview-invite` → `/a/mandat/{token}`, HTML live, poll 3 s sur `updatedAt`).
4. **Valider le mandat** (`PATCH` `status: FINAL`) : au moins une révision JPEG, `assertEngagementPublishable`, params figés (409 si modification ensuite).
5. Post-FINAL : sync échéances CRM + **HostedAsset** sur `sheet-stacked.jpg` → URL publique `GET /api/public/hosted/{hostedAssetId}`.

### Contenu `enterprise_mandate`

- Facturation **hebdo** : `paymentSchedule: []`, périodicité `WEEKLY`, solde libellé sur le lundi (pas de faux tableau 100 %).
- **Retard** : `latePaymentPercentPerDay` / `latePaymentGraceDays` (défaut 2 % / 7 j) ; dépassement horaire seulement si `amountDepassementHoraire > 0`.
- **Contreparties** : pas de ligne valorisation / pénalité affichée à 0 $ ; clause **substitution** au contrat.

### Regénération JPEG sans bump de version

Si `force=1` et `paramsHash` identique à la dernière révision, réécriture des fichiers `v{n}` existants (pas de nouvelle ligne version).

## Raster CDI (ops post-deploy)

- Fiche en jeu : largeur **1984 px**, raster **240 dpi** (`render-raster.ts`, `resize-fiche-jpeg.ts`).
- URLs publiques inchangées : réécriture sous `contracts/{id}/fiche/…`.

### Runbook regen masse

```bash
# Depuis le repo, sur le VPS prod scorp :
bash scripts/scorp-law/regen-all-final-deliverables.sh --limit 50
bash scripts/scorp-law/regen-all-final-deliverables.sh --since 2026-12-01T00:00:00Z --limit 100
```

Vérification spot :

```bash
curl -sI "https://<host-scorp>/api/public/contracts/{contractId}/sheet.jpg" | head
```

Batch API staff : `POST /api/portal/contracts/regen-deliverables/batch` body `{ "limit", "updatedAfter" }`.

## Déploiement

- Migration Prisma `20261213160000_engagement_preview_hosted` (`ClientEngagementPreviewInvite`, `hostedAssetId`).
- Deploy produit : `bash scripts/deploy/product.sh scorp` (migrations incluses).
- Après deploy CDI : lancer regen ops ci-dessus si besoin de netteté sur les fiches déjà FINAL.