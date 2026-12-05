# S·CORP.

Cabinet / Grand Livre (Next.js, Prisma `db-scorp`, contenu `content/scorp-law`).

## Origine

Extrait du monorepo [Khalandras.eu](https://github.com/Khalandras/Khalandras.eu) au commit source `04104a9d` (déc. 2025). Le code canon Scorp vit ici après bascule VPS.

## Dev

```bash
cp apps/web-scorp/.env.example apps/web-scorp/.env   # si présent
npm install
npm run dev --workspace=web-scorp
```

App : `http://127.0.0.1:3007`

## Build

```bash
npm run build
```

## Deploy host (VPS)

Depuis ce dépôt :

```bash
bash scripts/deploy/product.sh scorp --skip-tests
```

Ou depuis Khalandras.eu avec `SCORP_REPO_ROOT=/root/scorp` (wrapper historique).

## Arborescence

- `apps/web-scorp` : application Next
- `packages/db-scorp`, `auth`, `site`, `live-deploy`
- `content/scorp-law` : contrats et engagements
- `scripts/scorp-law` : migrations, smokes, helpers
- `scripts/deploy` : blue/green et tarball CI