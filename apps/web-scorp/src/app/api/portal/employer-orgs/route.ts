import { NextResponse } from "next/server";
import { getContractsApiUser, isManagerPlus } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { CompensationPolicy, EmployerLegalForm, scorpDb } from "@khalandras/db-scorp";
import { defaultPolicyForSector } from "@/lib/contracts/compensation-policies";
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
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", details: parsed.error.flatten() }, { status: 400 });
  }

  const skipOwner = parsed.data.skipOwner === true;
  let ownerUserId: string | undefined = user.id;
  if (skipOwner) {
    if (!isContractsStaff(user)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    ownerUserId = undefined;
  } else if (parsed.data.ownerUserId && parsed.data.ownerUserId !== user.id) {
    if (!isContractsStaff(user) && !isManagerPlus(user.siteRole)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    ownerUserId = parsed.data.ownerUserId;
  }

  const compensationPolicy =
    parsed.data.compensationPolicy ?? defaultPolicyForSector(parsed.data.defaultSectorId);

  const org = await scorpDb.employerOrganization.create({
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
    },
  });
  return NextResponse.json({ organization: org });
}