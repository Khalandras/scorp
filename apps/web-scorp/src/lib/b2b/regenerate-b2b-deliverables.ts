import type { InterOrgAgreement } from "@khalandras/db-scorp";
import { ContractSheetRasterStatus, scorpDb } from "@khalandras/db-scorp";
import { resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { renderB2bAgreementDocument } from "@/lib/contracts/b2b/render-b2b-agreement-document";
import { htmlToPdfBuffer } from "@/lib/contracts/render-pdf";
import { withContractRasterBrowser } from "@/lib/contracts/render-raster";
import { cropJpegPagesForStack } from "@/lib/contracts/crop-jpeg-page-margins";
import { stackJpegPagesVertical } from "@/lib/contracts/stack-jpeg-pages";
import { computeRasterStatus, preservedRasterStatusOnFailure } from "@/lib/contracts/regenerate-deliverables";
import { resolveDeliverableLinks } from "@/lib/exports/deliverable-links";
import { deleteScorpRelative, saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import {
  b2bPageRelativePath,
  b2bPdfRelativePath,
  b2bStackedRelativePath,
  publicB2bFullStackedUrl,
  publicB2bSheetPageUrl,
} from "@/lib/b2b/b2b-render-storage";

export type RegenerateB2bResult = {
  ok: boolean;
  errorCode?: "not_active" | "raster_failed";
  pageCount?: number;
  sheetRasterStatus?: ContractSheetRasterStatus;
  publicPageUrls?: string[];
  publicFullUrl?: string;
  printerUrl?: string;
  updatedAt?: Date;
  pdfUpdatedAt?: Date;
};

export async function regenerateB2bDeliverables(
  row: Pick<
    InterOrgAgreement,
    | "id"
    | "status"
    | "templateId"
    | "paramsJson"
    | "sheetPageCount"
    | "sheetRasterStatus"
    | "title"
    | "createdByUserId"
    | "hostedAssetIdFull"
  >,
): Promise<RegenerateB2bResult> {
  if (row.status !== "ACTIVE") {
    return { ok: false, errorCode: "not_active" };
  }

  const now = new Date();
  const params = resolveB2bParams(row.templateId, row.paramsJson as Record<string, unknown>);
  const html = renderB2bAgreementDocument(row.templateId, params);

  const prevCount = row.sheetPageCount ?? 0;
  let pageCount = 0;
  let anyRaster = false;
  let stackedKey: string | null = null;
  let stackedBytes = 0;

  try {
    await withContractRasterBrowser(async (htmlToJpegPages) => {
      const raster = await htmlToJpegPages(html);
      if (!raster || raster.pageCount === 0) return;
      anyRaster = true;
      for (let i = 0; i < raster.pageCount; i += 1) {
        await saveScorpBinaryAtKey(b2bPageRelativePath(row.id, i + 1), "image/jpeg", raster.pages[i]!);
      }
      const cropped = await cropJpegPagesForStack(raster.pages);
      const stacked = await stackJpegPagesVertical(cropped);
      stackedKey = await saveScorpBinaryAtKey(b2bStackedRelativePath(row.id), "image/jpeg", stacked);
      stackedBytes = stacked.length;
      if (prevCount > raster.pageCount) {
        for (let p = raster.pageCount + 1; p <= prevCount; p += 1) {
          await deleteScorpRelative(b2bPageRelativePath(row.id, p));
        }
      }
      pageCount = raster.pageCount;
    });
  } catch {
    anyRaster = false;
  }

  let pdfUpdatedAt: Date | undefined;
  try {
    const pdf = await htmlToPdfBuffer(html);
    await saveScorpBinaryAtKey(b2bPdfRelativePath(row.id), "application/pdf", pdf);
    pdfUpdatedAt = now;
  } catch {
    pdfUpdatedAt = undefined;
  }

  const sheetRasterStatus = computeRasterStatus(pageCount, 0, Boolean(pdfUpdatedAt));

  if (!anyRaster) {
    const had = row.sheetRasterStatus === "READY" || row.sheetRasterStatus === "PARTIAL" || prevCount > 0;
    if (had) {
      const preserved = preservedRasterStatusOnFailure(row.sheetRasterStatus, prevCount, 0);
      await scorpDb.interOrgAgreement.update({
        where: { id: row.id },
        data: { sheetUpdatedAt: now, sheetRasterStatus: preserved },
      });
      return { ok: false, errorCode: "raster_failed", sheetRasterStatus: preserved, pageCount: prevCount };
    }
    return { ok: false, errorCode: "raster_failed" };
  }

  const publicFullUrl = publicB2bFullStackedUrl(row.id);
  let hostedAssetIdFull = row.hostedAssetIdFull;
  let printerUrl = publicFullUrl;

  if (stackedKey && stackedBytes > 0) {
    const links = await resolveDeliverableLinks({
      storageKey: stackedKey,
      mimeType: "image/jpeg",
      byteSize: stackedBytes,
      uploadedById: row.createdByUserId,
      publicJpegUrl: publicFullUrl,
      label: `${row.title.trim().slice(0, 160) || "B2B"} · convention`,
      originalName: "full.jpg",
      existingHostedAssetId: row.hostedAssetIdFull,
    });
    printerUrl = links.printerUrl ?? publicFullUrl;
    if (links.hostedAssetId) hostedAssetIdFull = links.hostedAssetId;
  }

  await scorpDb.interOrgAgreement.update({
    where: { id: row.id },
    data: {
      sheetUpdatedAt: now,
      sheetPageCount: pageCount,
      sheetRasterStatus,
      pdfStorageKey: b2bPdfRelativePath(row.id),
      pdfUpdatedAt: pdfUpdatedAt ?? undefined,
      hostedAssetIdFull,
    },
  });

  const publicPageUrls = Array.from({ length: pageCount }, (_, i) => publicB2bSheetPageUrl(row.id, i + 1));

  return {
    ok: true,
    pageCount,
    sheetRasterStatus,
    publicPageUrls,
    publicFullUrl,
    printerUrl,
    updatedAt: now,
    pdfUpdatedAt,
  };
}