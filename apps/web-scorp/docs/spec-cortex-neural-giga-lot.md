# Cortex Neural Giga Lot

Graphe canonique `LedgerEdge` + profils `LedgerNodeProfile`, backfill idempotent, APIs REST, Quick-Parse RP, rendu multi-liens et HUD dossier de renseignement.

## Données

- `LedgerEdge` : catégorie, certitude, observations empilées, pas d’unicité bloquante sur la paire.
- `LedgerNodeProfile` : territoire, alerte, liens portail.
- Dual-write depuis `createLedgerLink` / sightings.

## APIs

- `GET /api/ledger/graph?since=24h|7d|all`
- `POST /api/ledger/edges`, `PATCH|DELETE /api/ledger/edges/[id]`
- `PATCH /api/ledger/nodes/[nodeKey]/profile`
- `POST /api/ledger/quick-parse`, `POST /api/ledger/quick-parse-commit`

## Ingestion organique (HUD)

- Bouton **+ Nouvelle entrée**, raccourci Ctrl+Shift+N, console `LedgerOrganicIngestConsole`.
- Glyphes SVG par type de nœud (plus d’emojis Unicode sur la carte).

## Recette

- Deux edges parallèles même paire visibles avec courbures distinctes.
- RUMOR en pointillé, badge ×N si observations multiples.
- Time-slider filtre via `since`.
- Gate fermé : 404 inchangé.