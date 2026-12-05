import type { EmploymentContract } from "@khalandras/db-scorp";
import { ContractSheetRasterStatus, scorpDb } from "@khalandras/db-scorp";
import {
  contractCertifiedPdfRelativePath,
  contractFicheStackedRelativePath,
  contractFullStackedRelativePath,
  contractLegacyPageRelativePath,
  contractPageRelativePath,
  publicContractFicheStackedUrl,
  publicContractFullStackedUrl,
  publicContractPdfUrl,
  publicContractSharePageUrl,
  publicContractSheetPageUrl,
  publicContractSheetPageUrls,
  type ContractDeliverableVariant,
} from "@/lib/contracts/contract-render-storage";
import { cropJpegPagesForStack } from "@/lib/contracts/crop-jpeg-page-margins";
import { resizeFicheStackForGame } from "@/lib/contracts/resize-fiche-jpeg";
import { stackJpegPagesVertical } from "@/lib/contracts/stack-jpeg-pages";
import { renderEmploymentContractHtml } from "@/lib/contracts/render-contract-html";
import { htmlToPdfBuffer } from "@/lib/contracts/render-pdf";
import { withContractRasterBrowser } from "@/lib/contracts/render-raster";
import { ensureSignatureFontsOnContract } from "@/lib/contracts/ensure-signature-fonts";
import { deleteScorpRelative, saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";

const RASTER_PRESETS: { presetId: string; variant: ContractDeliverableVariant }[] = [
  { presetId: "certified-full", variant: "full" },
  { presetId: "employee-fiche", variant: "fiche" },
];

export type RegenerateDeliverablesResult = {
  ok: boolean;
  errorCode?: "raster_failed" | "not_final";
  pageCount?: number;
  fichePageCount?: number;
  sheetRasterStatus?: ContractSheetRasterStatus;
  publicUrl?: string;
  publicFicheUrl?: string;
  publicFullUrl?: string;
  publicShareUrl?: string;
  publicPdfUrl?: string;
  publicPageUrls?: string[];
  publicFullPageUrls?: string[];
  updatedAt?: Date;
  pdfUpdatedAt?: Date;
  skippedRaster?: boolean;
  skippedMultiPage?: boolean;
};

export function computeRasterStatus(
  fullCount: number,
  ficheCount: number,
  _pdfOk?: boolean,
): ContractSheetRasterStatus {
  if (ficheCount > 0 && fullCount > 0) return "READY";
  if (ficheCount > 0 || fullCount > 0) return "PARTIAL";
  return "FAILED";
}

/** Statut conservé quand la regen raster échoue mais des livrables existaient déjà. */
export function preservedRasterStatusOnFailure(
  sheetRasterStatus: ContractSheetRasterStatus | null | undefined,
  prevFull: number,
  prevFiche: number,
): ContractSheetRasterStatus {
  if (sheetRasterStatus === "READY" || sheetRasterStatus === "PARTIAL") return sheetRasterStatus;
  if (prevFull > 0 && prevFiche > 0) return "READY";
  return "PARTIAL";
}

export async function regenerateContractDeliverables(
  contract: Pick<
    EmploymentContract,
    | "id"
    | "status"
    | "payloadJson"
    | "sheetPageCount"
    | "sheetFullPageCount"
    | "sheetFichePageCount"
    | "sheetRasterStatus"
    | "employerOrganizationId"
    | "employerKind"
  >,
): Promise<RegenerateDeliverablesResult> {
  if (contract.status !== "FINAL") {
    return { ok: false, errorCode: "not_final" };
  }

  const now = new Date();

  let fullCount = 0;
  let ficheCount = 0;
  let skippedMultiPage: boolean | undefined;
  let anyRaster = false;

  const prevFull = contract.sheetFullPageCount ?? contract.sheetPageCount ?? 0;
  const prevFiche = contract.sheetFichePageCount ?? 0;

  const contractForRender = await ensureSignatureFontsOnContract(contract);

  try {
    await withContractRasterBrowser(async (htmlToJpegPages) => {
      for (const { presetId, variant } of RASTER_PRESETS) {
        const html = await renderEmploymentContractHtml({ contract: contractForRender, presetId });
        const raster = await htmlToJpegPages(html);
        if (raster?.skippedMultiPage) skippedMultiPage = true;
        if (!raster || raster.pageCount === 0) continue;

        anyRaster = true;
        const previousCount = variant === "full" ? prevFull : prevFiche;

        for (let i = 0; i < raster.pageCount; i += 1) {
          let pageBuf = raster.pages[i]!;
          if (variant === "fiche") {
            pageBuf = await resizeFicheStackForGame(pageBuf);
          }
          await saveScorpBinaryAtKey(
            contractPageRelativePath(contract.id, i + 1, variant),
            "image/jpeg",
            pageBuf,
          );
        }

        if (raster.pages.length > 0) {
          const croppedForStack = await cropJpegPagesForStack(raster.pages);
          let stacked = await stackJpegPagesVertical(croppedForStack);
          if (variant === "fiche") {
            stacked = await resizeFicheStackForGame(stacked);
            await saveScorpBinaryAtKey(contractFicheStackedRelativePath(contract.id), "image/jpeg", stacked);
            await saveScorpBinaryAtKey(contractLegacyPageRelativePath(contract.id, 1), "image/jpeg", stacked);
          } else if (variant === "full") {
            await saveScorpBinaryAtKey(contractFullStackedRelativePath(contract.id), "image/jpeg", stacked);
          }
        }

        if (previousCount > raster.pageCount) {
          for (let p = raster.pageCount + 1; p <= previousCount; p += 1) {
            await deleteScorpRelative(contractPageRelativePath(contract.id, p, variant));
          }
        }

        if (variant === "full") fullCount = raster.pageCount;
        else ficheCount = raster.pageCount;
      }
    });
  } catch {
    anyRaster = false;
  }

  const fullHtml = await renderEmploymentContractHtml({
    contract: contractForRender,
    presetId: "certified-full",
  });
  let pdfOk = false;
  let pdfUpdatedAt: Date | undefined;
  try {
    const pdf = await htmlToPdfBuffer(fullHtml);
    await saveScorpBinaryAtKey(contractCertifiedPdfRelativePath(contract.id), "application/pdf", pdf);
    pdfOk = true;
    pdfUpdatedAt = now;
  } catch {
    pdfOk = false;
  }

  const sheetRasterStatus = computeRasterStatus(fullCount, ficheCount, pdfOk);

  if (!anyRaster) {
    const hadDeliverables =
      contract.sheetRasterStatus === "READY" ||
      contract.sheetRasterStatus === "PARTIAL" ||
      prevFull > 0 ||
      prevFiche > 0;

    if (hadDeliverables) {
      const preservedStatus = preservedRasterStatusOnFailure(
        contract.sheetRasterStatus,
        prevFull,
        prevFiche,
      );
      await scorpDb.employmentContract.update({
        where: { id: contract.id },
        data: {
          sheetUpdatedAt: now,
          sheetRasterStatus: preservedStatus,
        },
      });
      return {
        ok: false,
        errorCode: "raster_failed",
        sheetRasterStatus: preservedStatus,
        pageCount: prevFull,
        fichePageCount: prevFiche,
        skippedRaster: true,
        updatedAt: now,
      };
    }

    await scorpDb.employmentContract.update({
      where: { id: contract.id },
      data: {
        sheetUpdatedAt: now,
        sheetRasterStatus: "FAILED",
        sheetFullPageCount: null,
        sheetFichePageCount: null,
        sheetPageCount: null,
      },
    });
    return {
      ok: false,
      errorCode: "raster_failed",
      sheetRasterStatus: "FAILED",
      skippedRaster: true,
      updatedAt: now,
    };
  }

  await scorpDb.employmentContract.update({
    where: { id: contract.id },
    data: {
      pdfStorageKey: contractCertifiedPdfRelativePath(contract.id),
      sheetUpdatedAt: now,
      sheetFullPageCount: fullCount || null,
      sheetFichePageCount: ficheCount || null,
      sheetPageCount: fullCount || null,
      sheetRasterStatus,
      pdfUpdatedAt: pdfOk ? pdfUpdatedAt : undefined,
    },
  });

  return {
    ok: sheetRasterStatus !== "FAILED",
    pageCount: fullCount,
    fichePageCount: ficheCount,
    sheetRasterStatus,
    publicUrl: publicContractSheetPageUrl(contract.id, 1, undefined, "fiche"),
    publicFicheUrl: publicContractFicheStackedUrl(contract.id),
    publicFullUrl: publicContractFullStackedUrl(contract.id),
    publicShareUrl: publicContractSharePageUrl(contract.id),
    publicPdfUrl: publicContractPdfUrl(contract.id),
    publicPageUrls: publicContractSheetPageUrls(contract.id, ficheCount, undefined, "fiche"),
    publicFullPageUrls: publicContractSheetPageUrls(contract.id, fullCount, undefined, "full"),
    updatedAt: now,
    pdfUpdatedAt,
    skippedMultiPage,
    skippedRaster: false,
  };
}