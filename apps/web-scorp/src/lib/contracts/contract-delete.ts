import { scorpDb } from "@khalandras/db-scorp";
import { purgeContractDeliverables } from "@/lib/contracts/contract-purge-storage";

export async function deleteEmploymentContractRecord(
  contractId: string,
  counts?: {
    sheetPageCount?: number | null;
    sheetFullPageCount?: number | null;
    sheetFichePageCount?: number | null;
  },
): Promise<void> {
  await purgeContractDeliverables(contractId, counts);
  await scorpDb.employmentContract.delete({ where: { id: contractId } });
}