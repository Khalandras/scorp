import { htmlToContractJpegPages } from "@/lib/contracts/render-raster";
import { stackJpegPagesVertical } from "@/lib/contracts/stack-jpeg-pages";
import { aggregateCommisBordereauActs, commisBordereauActsCabinetTotal } from "@/lib/commis/aggregate-commis-bordereau";
import { assignBordereauActPseudonyms } from "@/lib/commis/bordereau-privacy";
import {
  fetchCommisBordereauRows,
  fetchCommisBordereauRowsForRange,
} from "@/lib/commis/fetch-commis-bordereau";
import {
  commisBordereauRelativePath,
  newCommisBordereauExportId,
  publicCommisBordereauUrl,
} from "@/lib/commis/commis-bordereau-storage";
import { renderCommisBordereauHtml } from "@/lib/commis/render-commis-bordereau";
import { hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";
import { registerHostedAssetFromStorageKey } from "@/lib/hosted-asset/register-hosted-from-storage-key";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import type { CommisBaremeAmounts } from "@/lib/commis/commis-bareme";
import { defaultCommisBaremeAmounts } from "@/lib/commis/commis-bareme";

export type BordereauExportParams = {
  weekStart?: string;
  weekFrom?: string;
  weekTo?: string;
  anonymized: boolean;
  bareme?: CommisBaremeAmounts;
};

export async function loadBordereauRows(params: BordereauExportParams) {
  const bareme = params.bareme ?? defaultCommisBaremeAmounts();
  if (params.weekFrom && params.weekTo) {
    return fetchCommisBordereauRowsForRange(params.weekFrom, params.weekTo, bareme);
  }
  if (params.weekStart) {
    return fetchCommisBordereauRows(params.weekStart, bareme);
  }
  return [];
}

export function resolveBordereauWeekBounds(params: BordereauExportParams): {
  weekFrom: string;
  weekTo: string;
} {
  const week = params.weekStart ?? params.weekFrom ?? params.weekTo ?? "";
  return {
    weekFrom: params.weekFrom ?? week,
    weekTo: params.weekTo ?? week,
  };
}

export async function renderBordereauDocument(
  params: BordereauExportParams,
): Promise<{ html: string; total: number; rowCount: number }> {
  const bareme = params.bareme ?? defaultCommisBaremeAmounts();
  const raw = await loadBordereauRows(params);
  const acts = aggregateCommisBordereauActs(raw, bareme);
  const rows = assignBordereauActPseudonyms(acts, params.anonymized);
  const { weekFrom, weekTo } = resolveBordereauWeekBounds(params);
  const html = renderCommisBordereauHtml({
    weekFrom,
    weekTo,
    rows,
    anonymized: params.anonymized,
    bareme,
  });
  return { html, total: commisBordereauActsCabinetTotal(acts), rowCount: acts.length };
}

export async function generateCommisBordereauJpeg(
  params: BordereauExportParams,
  opts: { uploadedById: string },
): Promise<
  | {
      exportId: string;
      jpegUrl: string;
      printerUrl: string | null;
      hostedAssetId: string | null;
    }
  | { error: "raster_failed" | "empty" }
> {
  const { html, rowCount } = await renderBordereauDocument(params);
  if (rowCount === 0) return { error: "empty" };
  const raster = await htmlToContractJpegPages(html);
  if (!raster?.pages.length) return { error: "raster_failed" };
  const stacked = raster.pages.length > 1 ? await stackJpegPagesVertical(raster.pages) : raster.pages[0]!;
  const exportId = newCommisBordereauExportId();
  const storageKey = await saveScorpBinaryAtKey(
    commisBordereauRelativePath(exportId),
    "image/jpeg",
    stacked,
  );
  const { weekFrom, weekTo } = resolveBordereauWeekBounds(params);
  const label =
    weekFrom === weekTo
      ? `Bordereau commis · semaine ${weekFrom}`
      : `Bordereau commis · ${weekFrom} à ${weekTo}`;
  const alias = await registerHostedAssetFromStorageKey({
    storageKey,
    mimeType: "image/jpeg",
    byteSize: stacked.length,
    uploadedById: opts.uploadedById,
    label,
  });
  const hostedAssetId = alias.ok ? alias.id : null;
  const printerUrl = hostedAssetId ? hostedAssetAbsoluteUrl(hostedAssetId) : null;
  return {
    exportId,
    jpegUrl: publicCommisBordereauUrl(exportId),
    printerUrl,
    hostedAssetId,
  };
}