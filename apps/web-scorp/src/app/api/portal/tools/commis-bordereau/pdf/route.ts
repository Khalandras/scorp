import { NextResponse } from "next/server";
import { getCommisBordereauApiUser } from "@/lib/commis/commis-api-auth";
import { commisBordereauExportSchema } from "@/lib/commis/commis-presence-schemas";
import { renderBordereauDocument, resolveBordereauWeekBounds } from "@/lib/commis/generate-commis-bordereau-export";
import { parseWeekStart } from "@/lib/commis/commis-week";
import { parseCommisBaremeFromExportBody } from "@/lib/commis/commis-bareme";
import { hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";
import { htmlToPdfBuffer } from "@/lib/contracts/render-pdf";

function validateWeeks(body: { weekStart?: string; weekFrom?: string; weekTo?: string }): boolean {
  if (body.weekStart && !parseWeekStart(body.weekStart)) return false;
  if (body.weekFrom && !parseWeekStart(body.weekFrom)) return false;
  if (body.weekTo && !parseWeekStart(body.weekTo)) return false;
  return true;
}

/** Rétrocompat : body weekStart ou plage, format via query ?format=pdf|html */
export async function POST(request: Request) {
  const authResult = await getCommisBordereauApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "pdf";

  const raw = await request.json();
  const normalized =
    raw && typeof raw === "object" && "weekStart" in raw && !("weekFrom" in raw)
      ? { weekStart: raw.weekStart, anonymized: raw.anonymized ?? true }
      : raw;

  const parsed = commisBordereauExportSchema.safeParse(normalized);
  if (!parsed.success || !validateWeeks(parsed.data)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const anonymized = parsed.data.anonymized !== undefined ? parsed.data.anonymized : true;
  if (!anonymized && !hasMinRole(user.siteRole, SiteRole.MANAGER)) {
    return NextResponse.json({ error: "forbidden_anonymized_only" }, { status: 403 });
  }

  const hasBaremeOverride =
    parsed.data.baremeComparution !== undefined ||
    parsed.data.baremePlea !== undefined ||
    parsed.data.baremeProces !== undefined;
  const bareme = hasBaremeOverride ? parseCommisBaremeFromExportBody(parsed.data) : undefined;

  const params = {
    weekStart: parsed.data.weekStart,
    weekFrom: parsed.data.weekFrom,
    weekTo: parsed.data.weekTo,
    anonymized,
    bareme,
  };

  const { html } = await renderBordereauDocument(params);
  const bounds = resolveBordereauWeekBounds(params);

  if (format === "html") {
    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const { portalPdfForbidden } = await import("@/lib/portal/pdf-portal-guard");
  if (portalPdfForbidden(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const pdf = await htmlToPdfBuffer(html);
  const filename = `bordereau-commis-${bounds.weekFrom}${bounds.weekTo !== bounds.weekFrom ? `_a_${bounds.weekTo}` : ""}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}