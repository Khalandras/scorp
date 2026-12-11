import { runLedgerEdgeBackfill } from "../../apps/web-scorp/src/lib/ledger/backfill-edges";

runLedgerEdgeBackfill()
  .then((r) => {
    console.log(JSON.stringify(r));
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });