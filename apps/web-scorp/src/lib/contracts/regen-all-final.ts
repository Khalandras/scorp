import type { EmploymentContract } from "@khalandras/db-scorp";
import { scorpDb } from "@khalandras/db-scorp";
import { regenerateContractDeliverables } from "@/lib/contracts/regenerate-deliverables";

export type RegenAllFinalOptions = {
  dryRun?: boolean;
  limit?: number;
  /** Ne regénère que les contrats mis à jour à partir de cette date (inclus). */
  updatedAfter?: Date;
};

export type RegenAllFinalResult = {
  total: number;
  ok: number;
  failed: number;
  skippedRaster: number;
  errors: { id: string; employeeDisplayName: string | null; message: string }[];
};

export async function regenAllFinalContracts(opts: RegenAllFinalOptions = {}): Promise<RegenAllFinalResult> {
  const limit = opts.limit && opts.limit > 0 ? Math.floor(opts.limit) : undefined;
  const contracts = await scorpDb.employmentContract.findMany({
    where: {
      status: "FINAL",
      ...(opts.updatedAfter ? { updatedAt: { gte: opts.updatedAfter } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });

  if (opts.dryRun) {
    return {
      total: contracts.length,
      ok: 0,
      failed: 0,
      skippedRaster: 0,
      errors: [],
    };
  }

  let ok = 0;
  let failed = 0;
  let skippedRaster = 0;
  const errors: RegenAllFinalResult["errors"] = [];

  for (const c of contracts) {
    try {
      const result = await regenerateContractDeliverables(c as EmploymentContract);
      if (result.ok) {
        ok += 1;
      } else {
        failed += 1;
        if (result.skippedRaster) skippedRaster += 1;
        errors.push({
          id: c.id,
          employeeDisplayName: c.employeeDisplayName,
          message: result.errorCode ?? "regen_failed",
        });
      }
    } catch (err) {
      failed += 1;
      errors.push({
        id: c.id,
        employeeDisplayName: c.employeeDisplayName,
        message: err instanceof Error ? err.message : "unknown_error",
      });
    }
  }

  return {
    total: contracts.length,
    ok,
    failed,
    skippedRaster,
    errors,
  };
}