import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canReadContract } from "@/lib/contracts/access";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import { renderContractDocument } from "@/lib/contracts/render-document";
import { renderEmploymentContractHtml } from "@/lib/contracts/render-contract-html";
import { htmlToPdfBuffer } from "@/lib/contracts/render-pdf";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

const PDF_PRESET = "certified-full";

export async function GET(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { portalPdfForbidden } = await import("@/lib/portal/pdf-portal-guard");
  if (portalPdfForbidden(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReadContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const payload = payloadFromJson(contract.payloadJson);
  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  const preset = url.searchParams.get("preset") ?? PDF_PRESET;

  if (format === "html") {
    const html = renderContractDocument({
      payload,
      presetId: preset,
      docStatus: contract.status,
      contractId: contract.id,
      employerKind: contract.employerKind,
    });
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const pdfPreset = url.searchParams.get("preset") ?? PDF_PRESET;
  const fullHtml = await renderEmploymentContractHtml({ contract, presetId: pdfPreset });
  const pdf = await htmlToPdfBuffer(fullHtml);
  const safeName = payload.employee.fullName.replace(/[^\w\s-]/g, "").trim() || "contrat";
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="cdi-${safeName}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}