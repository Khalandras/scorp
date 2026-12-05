import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canWriteContract } from "@/lib/contracts/access";
import {
  employeeInviteExpiry,
  newEmployeeInviteToken,
} from "@/lib/contracts/employee-invite";
import { publicEmployeeInviteCompleteUrl } from "@/lib/contracts/contract-render-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (contract.status !== "DRAFT") {
    return NextResponse.json({ error: "not_draft" }, { status: 409 });
  }
  if (!(await canWriteContract(user, contract))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const token = newEmployeeInviteToken();
  const expiresAt = employeeInviteExpiry();
  const updated = await scorpDb.employmentContract.update({
    where: { id },
    data: {
      employeeInviteToken: token,
      employeeInviteExpiresAt: expiresAt,
      employeeInviteSubmittedAt: null,
    },
  });

  return NextResponse.json({
    inviteUrl: publicEmployeeInviteCompleteUrl(token),
    expiresAt: expiresAt.toISOString(),
    submittedAt: updated.employeeInviteSubmittedAt,
  });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canWriteContract(user, contract))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await scorpDb.employmentContract.update({
    where: { id },
    data: {
      employeeInviteToken: null,
      employeeInviteExpiresAt: null,
    },
  });
  return NextResponse.json({ ok: true });
}