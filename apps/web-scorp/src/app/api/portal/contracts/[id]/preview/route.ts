import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canReadContract, canWriteContract } from "@/lib/contracts/access";
import { renderEmploymentContractHtml } from "@/lib/contracts/render-contract-html";
import { applyPayFromGrille } from "@/lib/contracts/enrich-payload";
import { lookupSectorGrade } from "@/lib/contracts/grille";
import type { ContractPayload } from "@/lib/contracts/types";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

const PRESETS = new Set(["certified-full", "employee-fiche", "sheet-a4", "full-legal"]);

function resolvePreset(raw: string | null): string {
  const id = raw?.trim() ?? "certified-full";
  return PRESETS.has(id) ? id : "certified-full";
}

function previewPayloadFromBody(
  body: ContractPayload,
  contract: { sectorId: string; grade: string },
  grade?: string,
  sectorId?: string,
): ContractPayload {
  const sid = sectorId ?? contract.sectorId;
  const g = grade ?? body.contract.grade ?? contract.grade;
  let payload = applyPayFromGrille(body, sid, g);
  const row = lookupSectorGrade(sid, g);
  if (row && payload.sector) {
    payload = {
      ...payload,
      sector: {
        ...payload.sector,
        packId: row.sector.packId,
        labelFr: row.sector.labelFr,
        sectorId: sid,
      },
      meta: {
        ...payload.meta,
        labelPackId: row.sector.labelPackId,
      },
    };
  }
  return payload;
}

async function renderPreview(
  contract: NonNullable<Awaited<ReturnType<typeof scorpDb.employmentContract.findUnique>>>,
  presetId: string,
  payloadOverride?: ContractPayload,
) {
  return renderEmploymentContractHtml({
    contract,
    presetId,
    payloadOverride,
  });
}

export async function GET(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReadContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const preset = resolvePreset(url.searchParams.get("preset"));
  const html = await renderPreview(contract, preset);

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReadContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    preset?: string;
    payload?: ContractPayload;
    grade?: string;
    sectorId?: string;
  };
  const preset = resolvePreset(body.preset ?? null);

  let payloadOverride: ContractPayload | undefined;
  if (body.payload && (await canWriteContract(user, contract))) {
    payloadOverride = previewPayloadFromBody(body.payload, contract, body.grade, body.sectorId);
  }

  const html = await renderPreview(contract, preset, payloadOverride);

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}