import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canReopenContract } from "@/lib/contracts/access";
import { payloadFromJson, reopenContractRecord } from "@/lib/contracts/contract-db";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReopenContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const payload = payloadFromJson(contract.payloadJson);
  await reopenContractRecord(id, payload, user.id);
  return NextResponse.json({ ok: true });
}