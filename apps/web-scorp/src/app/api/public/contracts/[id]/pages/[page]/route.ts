import { NextResponse } from "next/server";
import {
  type ContractDeliverableVariant,
  resolveStoredContractPage,
} from "@/lib/contracts/contract-render-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string; page: string }> };

function parseVariant(raw: string | null): ContractDeliverableVariant | "auto" {
  if (raw === "full" || raw === "fiche") return raw;
  return "auto";
}

export async function GET(request: Request, ctx: Ctx) {
  const { id, page } = await ctx.params;
  const pageNum = Number(String(page).replace(/\.jpg$/i, ""));
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    return new NextResponse(null, { status: 404 });
  }

  const url = new URL(request.url);
  const variant = parseVariant(url.searchParams.get("variant"));

  const contract = await scorpDb.employmentContract.findUnique({
    where: { id },
    select: {
      status: true,
      sheetUpdatedAt: true,
      sheetPageCount: true,
      sheetFullPageCount: true,
      sheetFichePageCount: true,
    },
  });
  if (!contract || contract.status !== "FINAL") {
    return new NextResponse(null, { status: 404 });
  }

  const maxFiche = contract.sheetFichePageCount ?? 0;
  const maxFull = contract.sheetFullPageCount ?? contract.sheetPageCount ?? 0;
  if (variant === "fiche" && pageNum > maxFiche && maxFiche > 0) {
    return new NextResponse(null, { status: 404 });
  }
  if (variant === "full" && pageNum > maxFull && maxFull > 0) {
    return new NextResponse(null, { status: 404 });
  }

  const file = await resolveStoredContractPage(id, pageNum, variant, readScorpMedia);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const etag = contract.sheetUpdatedAt?.toISOString() ?? "0";
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}-p${pageNum}-${file.resolvedVariant}"`,
    },
  });
}