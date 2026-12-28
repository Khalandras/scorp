import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getContractsApiUser, isManagerPlus } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { canAccessContractsModule } from "@/lib/contracts/access";
import {
  CompensationPolicy,
  EmployerLegalForm,
  OrgRole,
  OrganizationMemberStatus,
  scorpDb,
} from "@khalandras/db-scorp";
import { defaultPolicyForSector } from "@/lib/contracts/compensation-policies";
import { upsertOrganizationMemberInTx } from "@/lib/org/membership-service";
import { createEmployerOrgSelfService } from "@/lib/portal/create-employer-org-self-service";
import { claimRateLimit } from "@/lib/portal/claim-rate-limit";
import { resolveOptionalIbanPro } from "@/lib/banking/iban-api";
import { z } from "zod";

const createSchema = z.object({
  displayName: z.string().min(2).max(120),
  legalName: z.string().min(2).max(200),
  addressRp: z.string().min(5).max(2000),
  defaultSectorId: z.string().min(2).max(64),
  representativeName: z.string().min(2).max(120),
  legalForm: z.nativeEnum(EmployerLegalForm).optional(),
  compensationPolicy: z.nativeEnum(CompensationPolicy).optional(),
  ownerUserId: z.string().optional(),
  clientRecordId: z.string().optional(),
  skipOwner: z.boolean().optional(),
  ibanPro: z.string().max(32).optional(),
  bankAccountHolder: z.string().max(200).optional(),
});

export async function GET() {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const where = isContractsStaff(user) ? {} : { ownerUserId: user.id, status: "ACTIVE" as const };
  const orgs = await scorpDb.employerOrganization.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ organizations: orgs });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", details: parsed.error.flatten() }, { status: 400 });
  }

  const staff = isContractsStaff(user);
  const contractsUser = canAccessContractsModule(user);

  if (!staff && !contractsUser && user.siteRole !== "VISITOR") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (!staff) {
    const rl = claimRateLimit(`org-create:${user.id}`, 5, 60 * 60 * 1000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "rate_limited", retryAfterSec: rl.retryAfterSec },
        { status: 429 },
      );
    }
    if (parsed.data.skipOwner || parsed.data.ownerUserId) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    const result = await createEmployerOrgSelfService(user, parsed.data);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    const organization = await scorpDb.employerOrganization.findUnique({
      where: { id: result.organizationId },
    });
    return NextResponse.json(
      {
        organization,
        nextPath: `/portal/tools/contracts/org/${encodeURIComponent(result.organizationId)}`,
      },
      { status: 201 },
    );
  }

  const skipOwner = parsed.data.skipOwner === true;
  let ownerUserId: string | undefined = user.id;
  if (skipOwner) {
    ownerUserId = undefined;
  } else if (parsed.data.ownerUserId && parsed.data.ownerUserId !== user.id) {
    if (!isManagerPlus(user.siteRole)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    ownerUserId = parsed.data.ownerUserId;
  }

  const compensationPolicy =
    parsed.data.compensationPolicy ?? defaultPolicyForSector(parsed.data.defaultSectorId);

  let ibanPro: string | null = null;
  let bankAccountHolder: string | null = null;
  if (parsed.data.ibanPro) {
    const resolved = resolveOptionalIbanPro(parsed.data.ibanPro);
    if ("error" in resolved) {
      return NextResponse.json({ error: "invalid_iban", message: resolved.error }, { status: 400 });
    }
    ibanPro = resolved.ibanPro;
  }
  if (parsed.data.bankAccountHolder?.trim()) {
    bankAccountHolder = parsed.data.bankAccountHolder.trim();
  }

  const org = await scorpDb.$transaction(async (tx) => {
    const created = await tx.employerOrganization.create({
      data: {
        displayName: parsed.data.displayName,
        legalName: parsed.data.legalName,
        addressRp: parsed.data.addressRp,
        defaultSectorId: parsed.data.defaultSectorId,
        legalForm: parsed.data.legalForm ?? EmployerLegalForm.LTD,
        compensationPolicy,
        representativeName: parsed.data.representativeName,
        ownerUserId: ownerUserId ?? null,
        createdByUserId: user.id,
        clientRecordId: parsed.data.clientRecordId,
        ibanPro,
        bankAccountHolder,
      },
    });
    if (ownerUserId) {
      await upsertOrganizationMemberInTx(tx, {
        organizationId: created.id,
        userId: ownerUserId,
        orgRole: OrgRole.CEO,
        status: OrganizationMemberStatus.ACTIVE,
        actorUserId: user.id,
        transferPatron: true,
        reassignContractOwnership: false,
      });
    }
    return created;
  });

  return NextResponse.json({ organization: org });
}