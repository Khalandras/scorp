import { scorpDb } from "../../packages/db-scorp/src/index.ts";

const id = process.argv[2];
if (!id) {
  console.error("Usage: inspect-matter.ts <matterId>");
  process.exit(1);
}

async function main() {
  const m = await scorpDb.matter.findUnique({
    where: { id },
    include: {
      events: { orderBy: { occurredAt: "asc" } },
      assignments: true,
      commisPresences: true,
      reports: true,
      charges: true,
      procedureActs: { select: { id: true, title: true, status: true } },
    },
  });
  console.log(JSON.stringify(m, null, 2));
}

main().finally(() => scorpDb.$disconnect());