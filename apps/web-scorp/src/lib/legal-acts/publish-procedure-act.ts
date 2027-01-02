import { randomUUID } from "node:crypto";
import type { MatterAccessUser } from "@/lib/matter-access";
import { MatterExportKind, ProcedureActStatus, scorpDb } from "@khalandras/db-scorp";
import { matterAttorneySignatureSection } from "@/lib/matters/matter-jpeg-export";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { rasterProcedureActJpegPages } from "@/lib/legal-acts/legal-act-raster";
import {
  buildProcedureActDiscordMemo,
  enrichParamsWithActContext,
  renderProcedureActHtml,
} from "@/lib/legal-acts/legal-act-render";
import {
  publicLegalActPageUrl,
  registerPrinterHostedUrl,
} from "@/lib/exports/public-export-urls";
import { procedureActPageStorageKey, parseJpegStorageKeys } from "@/lib/legal-acts/legal-act-storage";
import { legalActPublishIssue } from "@/lib/legal-acts/legal-act-sender";
import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";

export async function publishProcedureActJpeg(
  user: MatterAccessUser,
  actId: string,
  baseUrl: string,
): Promise<
  | {
      revisionNumber: number;
      pageCount: number;
      pageUrls: string[];
      printerUrl: string | null;
      discordMemo: string;
      matterExportId?: string;
    }
  | { error: string }
> {
  const act = await scorpDb.procedureAct.findUnique({
    where: { id: actId },
    include: { matter: { select: { number: true, title: true } } },
  });
  if (!act) return { error: "not_found" };

  let params = mergeLegalActParams(
    act.templateKey,
    act.paramsJson as Record<string, unknown>,
  ) as ProcedureActParams;
  params = enrichParamsWithActContext(params, act);

  if (!String(params.recipientLabel ?? "").trim() && act.recipientLabel) {
    params.recipientLabel = act.recipientLabel;
  }
  const issue = legalActPublishIssue(act.templateKey, params);
  if (issue) return { error: issue };

  const sig = await matterAttorneySignatureSection(user.id);
  const html = renderProcedureActHtml({
    templateKey: act.templateKey,
    params,
    attorneySignatureHtml: sig,
    actTitle: act.title,
    isDraftPreview: false,
  });

  const pages = await rasterProcedureActJpegPages(html);
  if (!pages?.length) return { error: "raster_failed" };

  const lastRev = await scorpDb.procedureActRevision.findFirst({
    where: { actId },
    orderBy: { revisionNumber: "desc" },
    select: { revisionNumber: true },
  });
  const revisionNumber = (lastRev?.revisionNumber ?? 0) + 1;

  const keys: string[] = [];
  for (let i = 0; i < pages.length; i += 1) {
    const key = procedureActPageStorageKey(actId, revisionNumber, i + 1);
    await saveScorpBinaryAtKey(key, "image/jpeg", pages[i]!);
    keys.push(key);
  }

  await scorpDb.procedureActRevision.create({
    data: {
      actId,
      revisionNumber,
      paramsSnapshotJson: params as object,
      sheetPageCount: pages.length,
      jpegStorageKeys: keys,
      createdByUserId: user.id,
    },
  });

  let matterExportId: string | undefined;
  if (act.matterId) {
    const exportId = randomUUID();
    await scorpDb.matterExport.create({
      data: {
        id: exportId,
        matterId: act.matterId,
        kind: MatterExportKind.PROCEDURE_ACT,
        storageKey: keys[0]!,
        createdByUserId: user.id,
      },
    });
    matterExportId = exportId;
    await appendMatterAudit(act.matterId, user.id, "export.procedure_act", {
      actId,
      revisionNumber,
      exportId,
    });
  }

  await scorpDb.procedureAct.update({
    where: { id: actId },
    data: {
      status: ProcedureActStatus.FINAL,
      lastRasterAt: new Date(),
      sheetPageCount: pages.length,
      jpegStorageKeys: keys,
      matterExportId: matterExportId ?? act.matterExportId,
      updatedByUserId: user.id,
    },
  });

  const template = getLegalActTemplate(act.templateKey);
  const pageUrls = keys.map((_, i) =>
    publicLegalActPageUrl(actId, i + 1, revisionNumber, baseUrl),
  );
  const printerUrl = await registerPrinterHostedUrl({
    storageKey: keys[0]!,
    mimeType: "image/jpeg",
    byteSize: pages[0]!.length,
    uploadedById: user.id,
    label: `${act.title || template.title} · document`,
    originalName: "acte.jpg",
  });
  const discordMemo = buildProcedureActDiscordMemo({
    title: act.title || template.title,
    matterNumber: String(params.matterNumber ?? ""),
    recipientLabel: act.recipientLabel ?? undefined,
    templateKey: act.templateKey,
    pageUrls,
    printerUrl: printerUrl ?? pageUrls[0],
  });

  return { revisionNumber, pageCount: pages.length, pageUrls, printerUrl, discordMemo, matterExportId };
}

export function currentJpegKeysForAct(act: {
  jpegStorageKeys: unknown;
}): string[] {
  return parseJpegStorageKeys(act.jpegStorageKeys);
}