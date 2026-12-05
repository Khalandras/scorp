import { searchArticles } from "../../apps/web-scorp/src/lib/legal/legal-search";

async function main() {
  const q1 = await searchArticles({ q: "2.1.2", scope: "all", limit: 5 });
  const q2 = await searchArticles({
    q: "Quels sont les pouvoirs du Procureur",
    scope: "all",
    limit: 5,
  });
  console.log(
    "2.1.2",
    q1.hits.map((h) => `${h.reference} (${h.workKey})`),
    "unique",
    q1.uniqueSlug,
  );
  console.log("procureur", q2.hits.slice(0, 5).map((h) => h.reference));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
