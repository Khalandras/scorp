import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff, orgContractIdsForUser } from "@/lib/contracts/access";
import {
  buildInitialOrgPay,
  defaultScorpPayload,
  organizationToEmployerPayload,
} from "@/lib/contracts/enrich-payload";
import type { CompensationModel } from "@/lib/contracts/compensation-policies";
import { createDraftContract } from "@/lib/contracts/contract-db";
import { canCreateContractOnOrgAsync, contractOwnerUserIdForOrg } from "@/lib/contracts/org-access";
import { EmployerKind, scorpDb } from "@khalandras/db-scorp";
import { loadGrille } from "@/lib/contracts/content-loader";
import { lookupSectorGrade } from "@/lib/contracts/grille";
import type { ContractPayload } from "@/lib/contracts/types";

export async function GET() {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { listContractsScope } = await import("@/lib/contracts/access");
  const scope = listContractsScope(user);
  const orgMemberContractIds = scope.staffView ? [] : await orgContractIdsForUser(user.id);
  const where = scope.staffView
    ? {}
    : {
        OR: [
          { ownerUserId: scope.ownerUserId },
          ...(orgMemberContractIds.length > 0 ? [{ id: { in: orgMemberContractIds } }] : []),
        ],
      };
  const rows = await scorpDb.employmentContract.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      employeeDisplayName: true,
      grade: true,
      sectorId: true,
      weeklyAmount: true,
      updatedAt: true,
      employerKind: true,
    },
  });
  return NextResponse.json({ contracts: rows });
}

export async function POST(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  let body: { employerOrganizationId?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  if (body.employerOrganizationId) {
    const org = await scorpDb.employerOrganization.findFirst({
      where: {
        id: body.employerOrganizationId,
        status: "ACTIVE",
      },
    });
    if (!org || !(await canCreateContractOnOrgAsync(user, org))) {
      return NextResponse.json({ error: "org_not_found" }, { status: 404 });
    }
    const grille = loadGrille();
    const sectorMeta = grille.sectors.find((s) => s.id === org.defaultSectorId);
    const defaultGrade = sectorMeta?.grades.find((g) => g.gradeId === "confirme" || g.gradeId === "confirmed")
      ?? sectorMeta?.grades[0];
    if (!defaultGrade || !sectorMeta) {
      return NextResponse.json({ error: "sector_invalid" }, { status: 400 });
    }
    const policy = org.compensationPolicy as CompensationModel;
    const orgPay = buildInitialOrgPay(
      org.defaultSectorId,
      defaultGrade.gradeId,
      policy,
      grille.paymentFrequency,
    );
    const participationClauseId = orgPay.participationClauseId;
    const clauses: string[] = ["confidentiality_strict"];
    if (participationClauseId) clauses.push(participationClauseId);
    const payload: ContractPayload = {
      employer: organizationToEmployerPayload(org),
      employee: { civility: "M.", fullName: "", phoneRp: "" },
      contract: {
        jobTitle: defaultGrade.defaultJobTitle ?? defaultGrade.labelFr,
        contractDate: new Date().toISOString().slice(0, 10),
        grade: defaultGrade.gradeId,
        internalRulesVersion: "RI-ENTREPRISE-2026.01",
      },
      pay: orgPay,
      firm: { signingLawyerName: "Maître Zachary Sinclair" },
      sector: {
        packId: sectorMeta.packId,
        labelFr: sectorMeta.labelFr,
        sectorId: org.defaultSectorId,
      },
      clauses,
      meta: {
        labelPackId: sectorMeta.labelPackId,
        grilleVersion: grille.version,
        grilleEffectiveDate: grille.effectiveDate,
      },
    };
    const contract = await createDraftContract({
      createdByUserId: user.id,
      ownerUserId: contractOwnerUserIdForOrg(org),
      employerKind: EmployerKind.ORGANIZATION,
      employerOrganizationId: org.id,
      sectorId: org.defaultSectorId,
      grade: defaultGrade.gradeId,
      payload,
    });
    return NextResponse.json({ id: contract.id });
  }

  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const payload = defaultScorpPayload();
  const contract = await createDraftContract({
    createdByUserId: user.id,
    ownerUserId: user.id,
    employerKind: EmployerKind.PRESET,
    employerPresetId: "scorp",
    sectorId: payload.sector.sectorId,
    grade: payload.contract.grade,
    payload,
  });
  return NextResponse.json({ id: contract.id });
}