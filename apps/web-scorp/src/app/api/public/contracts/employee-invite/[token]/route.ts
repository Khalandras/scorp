import { NextResponse } from "next/server";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import {
  employeeInviteBodySchema,
  isEmployeeInviteActive,
  mergeEmployeeFromInvite,
} from "@/lib/contracts/employee-invite";
import { resolveOptionalIbanPersonal } from "@/lib/banking/iban-api";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ token: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { token } = await ctx.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const contract = await scorpDb.employmentContract.findFirst({
    where: { employeeInviteToken: token },
  });
  if (
    !contract ||
    contract.status !== "DRAFT" ||
    !isEmployeeInviteActive(contract.employeeInviteExpiresAt)
  ) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const parsed = employeeInviteBodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const ibanResolved = resolveOptionalIbanPersonal(parsed.data.ibanPersonal);
  if ("error" in ibanResolved) {
    return NextResponse.json({ error: "invalid_iban" }, { status: 400 });
  }

  const payload = payloadFromJson(contract.payloadJson);
  const merged = mergeEmployeeFromInvite(payload, {
    ...parsed.data,
    ibanPersonal: ibanResolved.ibanPersonal ?? undefined,
  });
  const fullName = merged.employee.fullName.trim();

  await scorpDb.employmentContract.update({
    where: { id: contract.id },
    data: {
      payloadJson: merged as object,
      employeeDisplayName: fullName || contract.employeeDisplayName,
      employeeInviteSubmittedAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}