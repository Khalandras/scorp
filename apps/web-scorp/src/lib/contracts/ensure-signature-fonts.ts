import type { EmploymentContract } from "@khalandras/db-scorp";
import { scorpDb } from "@khalandras/db-scorp";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import { applySignatureFontsToPayload } from "@/lib/contracts/signature-fonts";

export async function ensureSignatureFontsOnContract<
  T extends Pick<EmploymentContract, "id" | "payloadJson">,
>(contract: T): Promise<T> {
  const payload = payloadFromJson(contract.payloadJson);
  const raw = payload.meta?.signatureFonts;
  if (raw?.employer && raw?.employee) return contract;

  const nextPayload = applySignatureFontsToPayload(contract.id, payload);
  await scorpDb.employmentContract.update({
    where: { id: contract.id },
    data: { payloadJson: nextPayload as object },
  });
  return { ...contract, payloadJson: nextPayload as object };
}