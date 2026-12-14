import { NextResponse } from "next/server";
import { brand } from "@/content/brand";
import {
  portalEngagementMandatJpegUrl,
  publicEngagementSharePageUrl,
} from "@/lib/contracts/engagements/engagement-render-storage";
import { EngagementPublishError, generateEngagementRevision } from "@/lib/engagements/engagement-db";
import { publicEngagementMandatJpegUrl } from "@/lib/exports/public-export-urls";
import { syncEngagementHostedJpegAsset } from "@/lib/engagements/engagement-hosted-jpeg";
import { buildEngagementTransmissionRecap } from "@/lib/engagements/engagement-transmission-recap";
import { ClientEngagementStatus, type ClientEngagement, scorpDb } from "@khalandras/db-scorp";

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

    async function publicLinksForRow() {
      const isFinal = row.status === ClientEngagementStatus.FINAL;
      let hostedPublicUrl: string | null = null;
      if (isFinal) {
        const synced = await syncEngagementHostedJpegAsset(row.id, userId);
        hostedPublicUrl = synced?.publicUrl ?? null;
      }
      const publicMandatJpegUrl = isFinal ? publicEngagementMandatJpegUrl(row.id) : null;
      const printerUrl = hostedPublicUrl ?? publicMandatJpegUrl;
      return {
        sharePageUrl: isFinal ? publicEngagementSharePageUrl(row.id) : null,
        hostedPublicUrl,
        publicMandatJpegUrl,
        printerUrl,
      };
    }

    if (result.kind === "unchanged") {
      const last = await scorpDb.clientEngagementRevision.findFirst({
        where: { engagementId: row.id },
        orderBy: { version: "desc" },
      });
      const version = result.lastVersion;
      const publicLinks = await publicLinksForRow();
      const transmissionRecap =
        last && version
          ? buildEngagementTransmissionRecap({
              title: row.title,
              clientLabel: row.clientLabel,
              version,
              siteHost: brand.siteHost,
              sharePageUrl: publicLinks.sharePageUrl,
              printerUrl: publicLinks.printerUrl,
            })
          : undefined;
      return NextResponse.json({
        unchanged: true,
        version,
        jpegUrl: last ? portalEngagementMandatJpegUrl(row.id) : null,
        sharePageUrl: publicLinks.sharePageUrl,
        hostedPublicUrl: publicLinks.hostedPublicUrl,
        publicMandatJpegUrl: publicLinks.publicMandatJpegUrl,
        printerUrl: publicLinks.printerUrl,
        transmissionRecap,
      });
    }

    const publicLinks = await publicLinksForRow();
    const transmissionRecap = buildEngagementTransmissionRecap({
      title: row.title,
      clientLabel: row.clientLabel,
      version: result.revision.version,
      siteHost: brand.siteHost,
      sharePageUrl: publicLinks.sharePageUrl,
      printerUrl: publicLinks.printerUrl,
    });

    return NextResponse.json({
      version: result.revision.version,
      jpegUrl: result.jpegUrl,
      sharePageUrl: publicLinks.sharePageUrl,
      hostedPublicUrl: publicLinks.hostedPublicUrl,
      publicMandatJpegUrl: publicLinks.publicMandatJpegUrl,
      printerUrl: publicLinks.printerUrl,
      transmissionRecap,
    });
  } catch (e) {
    if (e instanceof EngagementPublishError) {
      return NextResponse.json({ error: e.code, message: e.message }, { status: 400 });
    }
    return NextResponse.json({ error: "generation_failed" }, { status: 500 });
  }
}