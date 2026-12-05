import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canReadContract, canWriteContract, isContractsStaff } from "@/lib/contracts/access";
import { regenerateContractSheet } from "@/lib/contracts/regenerate-sheet";
import { scorpDb } from "@khalandras/db-scorp";

export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReadContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (contract.status !== "FINAL") {
    return NextResponse.json({ error: "not_final" }, { status: 400 });
  }
  const mayRegen =
    isContractsStaff(user) ||
    contract.ownerUserId === user.id ||
    (await canWriteContract(user, { ...contract, status: "DRAFT" }));
  if (!mayRegen) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  try {
    const result = await regenerateContractSheet(contract);
    if (!result.ok) {
      const status = result.errorCode === "not_final" ? 400 : 503;
      return NextResponse.json(result, { status });
    }
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[contracts/render] regen failed:", msg);
    return NextResponse.json(
      {
        ok: false,
        errorCode: "raster_failed",
        message: "Erreur interne lors de la génération des livrables.",
      },
      { status: 503 },
    );
  }
}