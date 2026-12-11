import { NextResponse } from "next/server";
import { InterOrgAgreementStatus, type Prisma, scorpDb } from "@khalandras/db-scorp";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { createInterOrgDraft } from "@/lib/b2b/inter-org-agreement-workflow";
import { buildB2bAgreementListWhereAsync } from "@/lib/b2b/b2b-agreement-list-where";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";

export async function GET(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(request.url);
  const organizationId = url.searchParams.get("organizationId")?.trim();
  const statusParam = url.searchParams.get("status")?.trim() as InterOrgAgreementStatus | undefined;
  const take = Math.min(Math.max(Number(url.searchParams.get("take")) || 100, 1), 200);

  const where: Prisma.InterOrgAgreementWhereInput = await buildB2bAgreementListWhereAsync(user, {
    organizationId: organizationId || undefined,
    status:
      statusParam && Object.values(InterOrgAgreementStatus).includes(statusParam) ? statusParam : undefined,
  });

  const rows = await scorpDb.interOrgAgreement.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take,
    include: {
      authorOrg: { select: { id: true, displayName: true, legalName: true } },
      counterpartyOrg: { select: { id: true, displayName: true, legalName: true } },
      payerOrg: { select: { id: true, displayName: true, legalName: true } },
    },
  });

  return NextResponse.json({ agreements: rows });
}

export async function POST(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  let body: {
    authorOrgId?: string;
    counterpartyOrgId?: string;
    payerOrgId?: string;
    sectorId?: string;
    templateId?: string;
    title?: string;
    params?: Record<string, unknown>;
    selectedOfferings?: SelectedOfferingLine[];
    customArticles?: { id: string; title: string; body: string; sortOrder?: number }[];
    activationMode?: "ASYNC" | "CO_PRESENT_ATTEST" | "CO_PRESENT_DUAL";
    cabinetVisaPolicy?: "NONE" | "OPTIONAL_AFTER" | "REQUIRED_BEFORE_ACTIVE";
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!body.authorOrgId || !body.counterpartyOrgId || !body.payerOrgId || !body.sectorId) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  try {
    const row = await createInterOrgDraft(user, {
      authorOrgId: body.authorOrgId,
      counterpartyOrgId: body.counterpartyOrgId,
      payerOrgId: body.payerOrgId,
      sectorId: body.sectorId,
      templateId: body.templateId,
      title: body.title,
      params: body.params,
      selectedOfferings: body.selectedOfferings,
      customArticles: body.customArticles,
      activationMode: body.activationMode,
      cabinetVisaPolicy: body.cabinetVisaPolicy,
    });
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status = code === "forbidden" ? 403 : code === "org_not_found" ? 404 : 400;
    return NextResponse.json({ error: code }, { status });
  }
}