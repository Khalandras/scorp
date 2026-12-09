import { NextResponse } from "next/server";
import { brand } from "@/content/brand";
import { EngagementPublishError, generateEngagementRevision } from "@/lib/engagements/engagement-db";
import { buildEngagementTransmissionRecap } from "@/lib/engagements/engagement-transmission-recap";
import type { ClientEngagement } from "@khalandras/db-scorp";
import { scorpDb } from "@khalandras/db-scorp";

export async function postEngagementRevisionResponse(
  row: ClientEngagement,
  userId: string,
  opts: { format: "jpeg" | "html" | "pdf"; force: boolean },
): Promise<NextResponse> {
  if (opts.format === "pdf") {
    return NextResponse.json({ error: "format_retired" }, { status: 410 });
  }
  if (!row.organizationId) {
    return NextResponse.json({ error: "organization_required" }, { status: 409 });
  }

  try {
    const result = await generateEngagementRevision({
      engagement: row,
      userId,
      force: opts.force,
      format: opts.format,
    });

    if (result.kind === "html") {
      return new NextResponse(result.html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    if (result.kind === "unchanged") {
      const last = await scorpDb.clientEngagementRevision.findFirst({
        where: { engagementId: row.id },
        orderBy: { version: "desc" },
      });
      const version = result.lastVersion;
      const transmissionRecap =
        last && version
          ? buildEngagementTransmissionRecap({
              title: row.title,
              clientLabel: row.clientLabel,
              version,
              siteHost: brand.siteHost,
            })
          : undefined;
      return NextResponse.json({
        unchanged: true,
        version,
        jpegUrl: last
          ? `/api/portal/engagements/${encodeURIComponent(row.id)}/revisions/${last.version}/jpeg`
          : null,
        transmissionRecap,
      });
    }

    const transmissionRecap = buildEngagementTransmissionRecap({
      title: row.title,
      clientLabel: row.clientLabel,
      version: result.revision.version,
      siteHost: brand.siteHost,
    });

    return NextResponse.json({
      version: result.revision.version,
      jpegUrl: result.jpegUrl,
      transmissionRecap,
    });
  } catch (e) {
    if (e instanceof EngagementPublishError) {
      return NextResponse.json({ error: e.code, message: e.message }, { status: 400 });
    }
    return NextResponse.json({ error: "generation_failed" }, { status: 500 });
  }
}