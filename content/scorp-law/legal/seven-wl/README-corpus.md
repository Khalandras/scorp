# Corpus Seven WL

Édition **prod** : `seven-wl-legacy` (classeur août 2026, `1knyhr6WS7Lyna…`). Détail dans [`../corpora.json`](../corpora.json).

| `corpusKey` | Rôle |
|-------------|------|
| `seven-wl-legacy` | **Portail, calculateur, nouveaux dossiers** |
| `seven-wl-thomas` | Archivé (`deprecated`), hors parcours client |

Sources : `{sourceDir}/source/` par corpus (`meta/sheets.json`, `csv/`, `texte/`).

## Workflow

1. **Fetch** (Google Sheet → CSV + `texte/`)  
   `npx tsx scripts/scorp-law/fetch-seven-legal-sources.ts`  
   ou `--corpus seven-wl-legacy` pour une seule édition.

2. **Parse**  
   `npx tsx scripts/scorp-law/parse-seven-legal.ts --corpus seven-wl-legacy`  
   Sortie : `content/scorp-law/legal/generated/{corpusKey}.articles.json`.

3. **Seed DB**  
   `npx tsx scripts/scorp-law/seed.ts`  
   Upsert sur `(corpusKey, slug)`.

4. **Sentence-seven** (calculateur peine)  
   `npx tsx scripts/scorp-law/import-seven-sentence-corpus.ts --corpus seven-wl-legacy`  
   Données sous `content/scorp-law/sentence-seven/{corpusKey}/`.

5. **Smoke**  
   `bash scripts/scorp-law/smoke-seven-corpus.sh`

Doc produit : [`docs/scorp-law-firm/legal-seven-wl.md`](../../../docs/scorp-law-firm/legal-seven-wl.md).