/**
 * Vérifie que le jeu de démo alimente bien le graphe (compte nœuds / liens).
 * Usage : cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/verify-ledger-seed.ts
 */
import { buildLedgerGraph } from "../../apps/web-scorp/src/lib/ledger/build-graph.ts";
import { scorpDb } from "../../packages/db-scorp/src/index.ts";

async function main() {
  const payload = await buildLedgerGraph({});
  const kinds = new Set(payload.nodes.map((n) => n.kind));
  const linkKinds = new Set(payload.links.map((l) => l.kind));
  const minNodes = 10;
  if (payload.nodes.length < minNodes) {
    console.error(`verify-ledger-seed: attendu >= ${minNodes} nœuds, reçu ${payload.nodes.length}`);
    process.exit(1);
  }
  if (!kinds.has("person") || !kinds.has("vehicle")) {
    console.error(`verify-ledger-seed: kinds manquants ${[...kinds].join(",")}`);
    process.exit(1);
  }
  if (!linkKinds.has("co_sighting")) {
    console.error("verify-ledger-seed: aucun lien co_sighting");
    process.exit(1);
  }
  const orphan = payload.nodes.find((n) => n.kind === "vehicle" && n.label.includes("LEDGER"));
  if (!orphan) {
    console.error("verify-ledger-seed: véhicule LEDGER 01 absent");
    process.exit(1);
  }
  console.log(
    `verify-ledger-seed: OK nodes=${payload.nodes.length} links=${payload.links.length} focus=${payload.focusId ?? "none"}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());