import { NextResponse } from "next/server";
import { resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { canViewInterOrgAgreementAsync } from "@/lib/b2b/b2b-access";
import { updateInterOrgAgreement } from "@/lib/b2b/inter-org-agreement-workflow";
import { regenerateB2bDeliverables } from "@/lib/b2b/regenerate-b2b-deliverables";
import { scorpDb } from "@khalandras/db-scorp";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";

async function loadAgreement(id: string) {
  return scorpDb.interOrgAgreement.findUnique({
    where: { id },
    include: {
      authorOrg: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          representativeName: true,
          ownerUserId: true,
          createdByUserId: true,
          status: true,
        },
      },
      counterpartyOrg: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          representativeName: true,
          ownerUserId: true,
          createdByUserId: true,
          status: true,
        },
      },
      payerOrg: { select: { id: true, displayName: true, legalName: true } },
    },
  });
}

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await loadAgreement(id);
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canViewInterOrgAgreementAsync(user, row, row.authorOrg, row.counterpartyOrg))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const params = resolveB2bParams(row.templateId, row.paramsJson as Record<string, unknown>);
  return NextResponse.json({
    agreement: {
      ...row,
      params,
      selectedOfferings: row.selectedOfferingsJson,
    },
  });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  let body: {
    payerOrgId?: string;
    sectorId?: string;
    params?: Record<string, unknown>;
    selectedOfferings?: SelectedOfferingLine[];
    customArticles?: { id: string; title: string; body: string; sortOrder?: number }[];
    title?: string;
    activationMode?: "ASYNC" | "CO_PRESENT_ATTEST" | "CO_PRESENT_DUAL";
    cabinetVisaPolicy?: "NONE" | "OPTIONAL_AFTER" | "REQUIRED_BEFORE_ACTIVE";
    matterId?: string | null;
    counterpartyOrgId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  try {
    const row = await updateInterOrgAgreement(user, id, body);
    if (row.status === "ACTIVE") {
      await regenerateB2bDeliverables(row).catch(() => undefined);
    }
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status =
      code === "forbidden"
        ? 403
        : code === "not_editable"
          ? 409
          : code === "matter_not_found"
            ? 400
            : 400;
    return NextResponse.json({ error: code }, { status });
  }
}