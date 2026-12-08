# Corpus Seven WL (dual édition)

Deux éditions versionnées, décrites dans [`../corpora.json`](../corpora.json) :

| `corpusKey` | Rôle |
|-------------|------|
| `seven-wl-legacy` | Export historique Seven WL |
| `seven-wl-thomas` | MAJ Thomas (défaut nouveaux dossiers / portail) |

Sources : `{sourceDir}/source/` par corpus (`meta/sheets.json`, `csv/`, `texte/`).

## Workflow

1. **Fetch** (Google Sheet → CSV + `texte/`)  
   `npx tsx scripts/scorp-law/fetch-seven-legal-sources.ts`  
   ou `--corpus seven-wl-thomas` pour une seule édition.  
   Le script refuse un onglet dont le texte duplique la constitution (mauvais `gid`).

2. **Parse**  
   `npx tsx scripts/scorp-law/parse-seven-legal.ts`  
   ou `--corpus <key>`.  
   Sortie : `content/scorp-law/legal/generated/{corpusKey}.articles.json`.

3. **Seed DB**  
   Depuis la racine du monorepo, avec `.env` web-scorp :  
   `npx tsx scripts/scorp-law/seed.ts`  
   Upsert sur `(corpusKey, slug)`.  
   Admin : `--replace-legal-corpus seven-wl-thomas` pour vider une édition avant re-seed.

4. **Sentence-seven** (calculateur peine)  
   `npx tsx scripts/scorp-law/import-seven-sentence-corpus.ts --corpus seven-wl-thomas`  
   Données sous `content/scorp-law/sentence-seven/{corpusKey}/`.

5. **Smoke**  
   `bash scripts/scorp-law/smoke-seven-corpus.sh` (compteurs DB vs JSON générés).

Doc produit : [`docs/scorp-law-firm/legal-seven-wl.md`](../../../docs/scorp-law-firm/legal-seven-wl.md).