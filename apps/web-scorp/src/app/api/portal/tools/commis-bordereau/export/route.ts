import { NextResponse } from "next/server";
import { getCommisBordereauApiUser } from "@/lib/commis/commis-api-auth";
import { commisBordereauExportSchema } from "@/lib/commis/commis-presence-schemas";
import {
  generateCommisBordereauJpeg,
  renderBordereauDocument,
  resolveBordereauWeekBounds,
} from "@/lib/commis/generate-commis-bordereau-export";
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

export async function POST(request: Request) {
  const authResult = await getCommisBordereauApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "html";

  const parsed = commisBordereauExportSchema.safeParse(await request.json());
  if (!parsed.success || !validateWeeks(parsed.data)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const anonymized =
    parsed.data.anonymized !== undefined
      ? parsed.data.anonymized
      : true;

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

  if (format === "jpeg") {
    const out = await generateCommisBordereauJpeg(params, { uploadedById: user.id });
    if ("error" in out) {
      const status = out.error === "empty" ? 400 : 503;
      return NextResponse.json({ error: out.error }, { status });
    }
    return NextResponse.json(out);
  }

  const { html, total, rowCount } = await renderBordereauDocument(params);
  const bounds = resolveBordereauWeekBounds(params);

  if (format === "html") {
    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  if (format === "pdf") {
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

  return NextResponse.json({ error: "invalid_format" }, { status: 400 });
}