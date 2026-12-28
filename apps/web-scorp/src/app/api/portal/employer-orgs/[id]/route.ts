import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canEditEmployerOrg } from "@/lib/contracts/org-access";
import {
  deleteEmployerOrganization,
  employerOrgDeleteBlockers,
} from "@/lib/contracts/employer-org-delete";
import { hasMinRole } from "@/lib/session";
import {
  CompensationPolicy,
  EmployerLegalForm,
  OrgAccountTier,
  OrgCrmStage,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";
import { defaultPolicyForSector } from "@/lib/contracts/compensation-policies";
import { validateOrgThemeOverride } from "@/lib/contracts/org-theme-override";
import { resolveOptionalIbanPro } from "@/lib/banking/iban-api";
import { z } from "zod";

const patchSchema = z.object({
  displayName: z.string().min(2).max(120).optional(),
  legalName: z.string().min(2).max(200).optional(),
  addressRp: z.string().min(5).max(2000).optional(),
  defaultSectorId: z.string().min(2).max(64).optional(),
  legalForm: z.nativeEnum(EmployerLegalForm).optional(),
  compensationPolicy: z.nativeEnum(CompensationPolicy).optional(),
  representativeName: z.string().min(2).max(120).optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
  crmStage: z.nativeEnum(OrgCrmStage).optional(),
  accountTier: z.nativeEnum(OrgAccountTier).optional(),
  contractThemeJson: z.unknown().optional(),
  ibanPro: z.string().max(32).optional().nullable(),
  bankAccountHolder: z.string().max(200).optional().nullable(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const org = await scorpDb.employerOrganization.findUnique({ where: { id } });
  if (!org) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!canEditEmployerOrg(user, org)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const data = { ...parsed.data };
  if (data.defaultSectorId && data.compensationPolicy === undefined) {
    data.compensationPolicy = defaultPolicyForSector(data.defaultSectorId) as CompensationPolicy;
  }

  if (parsed.data.ibanPro !== undefined) {
    const resolved = resolveOptionalIbanPro(parsed.data.ibanPro);
    if ("error" in resolved) {
      return NextResponse.json({ error: "invalid_iban", message: resolved.error }, { status: 400 });
    }
    data.ibanPro = resolved.ibanPro;
  }
  if (parsed.data.bankAccountHolder !== undefined) {
    data.bankAccountHolder = parsed.data.bankAccountHolder?.trim() || null;
  }

  let contractThemeJson: object | undefined;
  if (parsed.data.contractThemeJson !== undefined) {
    const validated = validateOrgThemeOverride(parsed.data.contractThemeJson);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    contractThemeJson = validated.value as object;
  }

  const updateData = {
    displayName: data.displayName,
    legalName: data.legalName,
    addressRp: data.addressRp,
    defaultSectorId: data.defaultSectorId,
    legalForm: data.legalForm,
    compensationPolicy: data.compensationPolicy,
    representativeName: data.representativeName,
    status: data.status,
    crmStage: data.crmStage,
    accountTier: data.accountTier,
    ...(data.ibanPro !== undefined ? { ibanPro: data.ibanPro } : {}),
    ...(data.bankAccountHolder !== undefined ? { bankAccountHolder: data.bankAccountHolder } : {}),
    ...(contractThemeJson !== undefined ? { contractThemeJson } : {}),
  };

  const updated = await scorpDb.employerOrganization.update({
    where: { id },
    data: updateData,
  });
  return NextResponse.json({ organization: updated });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!hasMinRole(user.siteRole, SiteRole.MANAGER)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const org = await scorpDb.employerOrganization.findUnique({ where: { id } });
  if (!org) return NextResponse.json({ error: "not_found" }, { status: 404 });

  let body: { confirm?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  if (body.confirm?.trim() !== org.displayName.trim()) {
    return NextResponse.json({ error: "confirm_mismatch" }, { status: 400 });
  }

  const blockers = await employerOrgDeleteBlockers(id);
  if (blockers.finalContracts.length || blockers.finalEngagements.length) {
    return NextResponse.json({ error: "blocked", blockers }, { status: 409 });
  }

  await deleteEmployerOrganization(id);
  return NextResponse.json({ ok: true });
}