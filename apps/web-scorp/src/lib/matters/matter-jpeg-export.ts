import { randomUUID } from "node:crypto";
import {
  publicMatterExportSheetUrl,
  registerPrinterHostedUrl,
} from "@/lib/exports/public-export-urls";
import { htmlToSentenceSheetJpeg } from "@/lib/legal/seven-sentence/raster-sheet";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import { AssignmentRole, MatterExportKind, scorpDb } from "@khalandras/db-scorp";

export async function rasterMatterExportJpeg(params: {
  matterId: string;
  kind: MatterExportKind;
  html: string;
  createdByUserId: string;
  baseUrl: string;
  apiPathSegment: string;
  discordMemo?: string;
}): Promise<
  | { jpegUrl: string; exportId: string; printerUrl: string | null; discordMemo?: string }
  | { error: "raster_failed" }
> {
  const jpeg = await htmlToSentenceSheetJpeg(params.html);
  if (!jpeg) return { error: "raster_failed" };
  const exportId = randomUUID();
  const key = `matters/${params.matterId}/${params.apiPathSegment}/${exportId}.jpg`;
  await saveScorpBinaryAtKey(key, "image/jpeg", jpeg);
  await scorpDb.matterExport.create({
    data: {
      id: exportId,
      matterId: params.matterId,
      kind: params.kind,
      storageKey: key,
      createdByUserId: params.createdByUserId,
    },
  });

  const leads = await scorpDb.matterAssignment.findMany({
    where: { matterId: params.matterId, role: AssignmentRole.LEAD },
    select: { userId: true },
  });
  if (leads.length > 0) {
    const { createPortalNotification } = await import("@/lib/portal/notifications");
    const title = `Livrable · ${params.kind}`;
    for (const lead of leads) {
      if (lead.userId === params.createdByUserId) continue;
      await createPortalNotification({
        userId: lead.userId,
        kind: "matter_export",
        title,
        href: `/portal/matters/${params.matterId}`,
      });
    }
  }
  const jpegUrl = publicMatterExportSheetUrl(exportId, params.baseUrl);
  const printerUrl = await registerPrinterHostedUrl({
    storageKey: key,
    mimeType: "image/jpeg",
    byteSize: jpeg.length,
    uploadedById: params.createdByUserId,
    label: `Livrable dossier · ${params.kind}`,
    originalName: "export.jpg",
  });
  return { jpegUrl, exportId, printerUrl: printerUrl ?? jpegUrl, discordMemo: params.discordMemo };
}

export function matterExportFooter(): string {
  return `<p class="muted">S·CORP. · Los Santos, San Andreas</p>`;
}

export async function matterAttorneySignatureSection(userId: string): Promise<string> {
  const { resolveUserSignatureBlock } = await import("@/lib/contracts/contract-signature-html");
  const block = await resolveUserSignatureBlock(userId);
  if (!block) return "";
  return `<div style="margin-top:28px"><p class="muted" style="font-size:11px;margin-bottom:6px">Pour le cabinet</p>${block}</div>`;
}