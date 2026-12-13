import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { regenAllFinalContracts } from "@/lib/contracts/regen-all-final";

export const maxDuration = 300;

export async function POST(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { dryRun?: boolean; limit?: number; updatedAfter?: string } = {};
  try {
    const raw = await request.text();
    if (raw.trim()) body = JSON.parse(raw) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const limit = body.limit && body.limit > 0 ? Math.min(Math.floor(body.limit), 200) : undefined;
  let updatedAfter: Date | undefined;
  if (body.updatedAfter?.trim()) {
    const parsed = new Date(body.updatedAfter);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json({ error: "invalid_updatedAfter" }, { status: 400 });
    }
    updatedAfter = parsed;
  }
  const result = await regenAllFinalContracts({
    dryRun: body.dryRun === true,
    limit,
    updatedAfter,
  });
  const status = result.failed > 0 ? 207 : 200;
  return NextResponse.json(result, { status });
}