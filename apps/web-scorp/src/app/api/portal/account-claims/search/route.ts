import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  searchClientRecordClaim,
  searchEmployerOrgClaim,
} from "@/lib/portal/account-claims";
import { AccountClaimKind } from "@khalandras/db-scorp";
import { claimRateLimit } from "@/lib/portal/claim-rate-limit";
import { z } from "zod";

const clientSchema = z.object({
  kind: z.literal(AccountClaimKind.CLIENT_RECORD),
  matterNumber: z.string().min(3).max(40).optional(),
  civilName: z.string().min(2).max(120).optional(),
  clientRecordId: z.string().min(1).optional(),
});

const employerSchema = z.object({
  kind: z.literal(AccountClaimKind.EMPLOYER_ORG),
  query: z.string().min(2).max(80),
});

const bodySchema = z.discriminatedUnion("kind", [clientSchema, employerSchema]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const rl = claimRateLimit(`claim-search:${session.user.id}`);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited", retryAfterSec: rl.retryAfterSec },
      { status: 429 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (parsed.data.kind === AccountClaimKind.CLIENT_RECORD) {
    const result = await searchClientRecordClaim(parsed.data);
    return NextResponse.json(result);
  }

  const result = await searchEmployerOrgClaim(parsed.data.query);
  return NextResponse.json(result);
}