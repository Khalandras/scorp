import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  createAccountClaim,
  listAccountClaimsForUser,
} from "@/lib/portal/account-claims";
import { AccountClaimKind, OrgRole } from "@khalandras/db-scorp";
import { claimRateLimit } from "@/lib/portal/claim-rate-limit";
import { z } from "zod";

const createSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal(AccountClaimKind.CLIENT_RECORD),
    clientRecordId: z.string().min(1),
    identityNote: z.string().max(2000).optional(),
  }),
  z.object({
    kind: z.literal(AccountClaimKind.EMPLOYER_ORG),
    employerOrgId: z.string().min(1),
    requestedOrgRole: z.nativeEnum(OrgRole),
    claimedRoleLabel: z.string().max(120).optional(),
    identityNote: z.string().min(20).max(4000),
  }),
]);

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const claims = await listAccountClaimsForUser(session.user.id);
  return NextResponse.json({ claims });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const rl = claimRateLimit(`claim-create:${session.user.id}`);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited", retryAfterSec: rl.retryAfterSec },
      { status: 429 },
    );
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const data = parsed.data;
  const result = await createAccountClaim({
    requesterUserId: session.user.id,
    kind: data.kind,
    clientRecordId: data.kind === AccountClaimKind.CLIENT_RECORD ? data.clientRecordId : undefined,
    employerOrgId: data.kind === AccountClaimKind.EMPLOYER_ORG ? data.employerOrgId : undefined,
    claimedRoleLabel: data.kind === AccountClaimKind.EMPLOYER_ORG ? data.claimedRoleLabel : undefined,
    requestedOrgRole: data.kind === AccountClaimKind.EMPLOYER_ORG ? data.requestedOrgRole : undefined,
    identityNote:
      data.identityNote?.trim() ||
      (data.kind === AccountClaimKind.CLIENT_RECORD ? "Rattachement dossier client." : ""),
  });

  if ("error" in result) {
    const status = result.error === "duplicate_pending" ? 409 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json(result, { status: 201 });
}