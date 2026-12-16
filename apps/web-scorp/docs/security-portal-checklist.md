# Checklist sécurité portal (revue rapide)

Rappels pour les changements sous `apps/web-scorp`, surtout après un gros diff agent ou IA.

## Next.js RSC / client

- Ne pas passer de **fonction** (ni `Date`, `Map`, classes) d'un Server Component vers un `"use client"`. Préférer des strings sérialisables (`articleReturnQs`, ids, flags).
- Les `"use client"` sous `components/portal/code/` et `CodeSearchPanel` ne doivent pas importer Prisma, `legal-search` complet, `load-corpus`, `legal-chapter-tree` (sauf `import type`). Voir `npm run test:portal-security`.

## API `api/portal/*`

- Chaque route : session + rôle minimal + accès métier (`assertMatterAccess`, `canAccessProcedureAct`, etc.). Le middleware ne remplace pas l'auth par route.

## HTML utilisateur

- Tout contenu dynamique avant `dangerouslySetInnerHTML` : échappement (`escapeHtml`, `highlightEscapedText`, `freeTextToHtml`).

## URLs publiques (choix métier)

- JPEG, `hosted`, mandats, actes publiés, recherche `/api/public/legal/search` : accès sans session assumé pour partage Discord / vitrine. Ne pas « sécuriser » sans décision produit explicite.

## Épingles bibliothèque code

- `POST /api/portal/code/pins` : l'article doit appartenir au `corpusKey` résolu (cookie/query). Stockage `corpusKey` = celui de l'article en base.