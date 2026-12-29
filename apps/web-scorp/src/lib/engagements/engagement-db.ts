import {
  getTemplate,
  resolveEngagementParams,
} from "@/lib/contracts/engagements/engagement-registry";
import {
  engagementRevisionPageRelativePath,
  engagementRevisionStackedRelativePath,
  portalEngagementMandatJpegUrl,
} from "@/lib/contracts/engagements/engagement-render-storage";
import { hashEngagementParams, hashPdfBuffer } from "@/lib/contracts/engagements/engagement-params-hash";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { renderEngagementDocument } from "@/lib/contracts/engagements/render-engagement-document";
import { cropJpegPagesForStack } from "@/lib/contracts/crop-jpeg-page-margins";
import { withContractRasterBrowser } from "@/lib/contracts/render-raster";
import { stackJpegPagesVertical } from "@/lib/contracts/stack-jpeg-pages";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import {
  ClientEngagementStatus,
  type ClientEngagement,
  scorpDb,
} from "@khalandras/db-scorp";
import { assertEngagementPublishable, EngagementPublishError } from "@/lib/engagements/engagement-publish-validation";
import {
  engagementParamsForHash,
  resolveEngagementParamsForRender,
} from "@/lib/engagements/engagement-render-params";

export { EngagementPublishError };

export function engagementTitleFromParams(templateId: string, params: EngagementParams): string {
  const t = getTemplate(templateId);
  const client = String(params.clientLegalName || "").trim();
  if (client) return `${client} · ${t.title}`;
  return t.title;
}

export function clientLabelFromParams(params: EngagementParams): string | null {
  const client = String(params.clientLegalName || "").trim();
  return client || null;
}

export async function createEngagementDraft(input: {
  templateId: string;
  createdByUserId: string;
  matterId?: string | null;
  organizationId?: string | null;
  params?: Record<string, unknown>;
}) {
  const params = resolveEngagementParams(input.templateId, input.params) as EngagementParams;
  const paramsHash = hashEngagementParams(params);
  const title = engagementTitleFromParams(input.templateId, params);
  return scorpDb.clientEngagement.create({
    data: {
      templateId: input.templateId,
      status: ClientEngagementStatus.DRAFT,
      title,
      paramsJson: params as object,
      paramsHash,
      matterId: input.matterId ?? null,
      organizationId: input.organizationId ?? null,
      clientLabel: clientLabelFromParams(params),
      createdByUserId: input.createdByUserId,
    },
  });
}

export async function updateEngagementDraft(
  engagement: ClientEngagement,
  patch: {
    paramsJson?: Record<string, unknown>;
    status?: ClientEngagementStatus;
    matterId?: string | null;
    organizationId?: string | null;
    updatedByUserId: string;
  },
) {
  const params = resolveEngagementParams(
    engagement.templateId,
    (patch.paramsJson ?? engagement.paramsJson) as Record<string, unknown>,
  ) as EngagementParams;
  const paramsHash = hashEngagementParams(params);
  const title = engagementTitleFromParams(engagement.templateId, params);
  const updated = await scorpDb.clientEngagement.update({
    where: { id: engagement.id },
    data: {
      paramsJson: params as object,
      paramsHash,
      title,
      clientLabel: clientLabelFromParams(params),
      status: patch.status,
      matterId: patch.matterId !== undefined ? patch.matterId : undefined,
      organizationId: patch.organizationId !== undefined ? patch.organizationId : undefined,
      updatedByUserId: patch.updatedByUserId,
      ...(patch.status === ClientEngagementStatus.FINAL ? { finalizedAt: new Date() } : {}),
    },
  });
  if (patch.status === ClientEngagementStatus.FINAL) {
    const { syncEngagementInstallmentsFromParams } = await import("@/lib/engagements/installment-sync");
    await syncEngagementInstallmentsFromParams(updated.id);
    const { syncEngagementHostedJpegAsset } = await import("@/lib/engagements/engagement-hosted-jpeg");
    await syncEngagementHostedJpegAsset(updated.id, patch.updatedByUserId);
  }
  return updated;
}

export async function renderEngagementHtmlForParams(
  templateId: string,
  paramsInput: Record<string, unknown>,
  opts?: {
    userId?: string;
    engagementId?: string;
    embedPreview?: boolean;
    hideHud?: boolean;
    draftWatermark?: boolean;
  },
): Promise<string> {
  const params = await resolveEngagementParamsForRender(templateId, paramsInput, opts);
  return renderEngagementDocument(templateId, params, {
    engagementId: opts?.engagementId,
    embedPreview: opts?.embedPreview === true,
    hideHud: opts?.hideHud === true,
    draftWatermark: opts?.draftWatermark === true,
  });
}

export async function generateEngagementRevision(input: {
  engagement: ClientEngagement;
  userId: string;
  force?: boolean;
  format?: "jpeg" | "html" | "pdf";
}): Promise<
  | { kind: "html"; html: string }
  | {
      kind: "jpeg";
      revision: { version: number; pdfSha256: string };
      jpegUrl: string;
      stackedBuffer: Buffer;
    }
  | { kind: "unchanged"; lastVersion: number }
> {
  const baseParams = resolveEngagementParams(
    input.engagement.templateId,
    input.engagement.paramsJson as Record<string, unknown>,
  ) as EngagementParams;
  const params = await resolveEngagementParamsForRender(
    input.engagement.templateId,
    input.engagement.paramsJson as Record<string, unknown>,
    { userId: input.userId, engagementId: input.engagement.id },
  );
  const paramsHash = hashEngagementParams(engagementParamsForHash(baseParams));
  const html = renderEngagementDocument(input.engagement.templateId, params, {
    engagementId: input.engagement.id,
  });

  if (input.format === "html") {
    return { kind: "html", html };
  }

  assertEngagementPublishable(baseParams);

  const last = await scorpDb.clientEngagementRevision.findFirst({
    where: { engagementId: input.engagement.id },
    orderBy: { version: "desc" },
  });
  const rewriteSameVersion =
    Boolean(input.force) && last !== null && last.paramsHash === paramsHash;

  if (!input.force && last && last.paramsHash === paramsHash) {
    return { kind: "unchanged", lastVersion: last.version };
  }

  const version = rewriteSameVersion ? last!.version : (last?.version ?? 0) + 1;
  let stacked: Buffer = Buffer.alloc(0);
  let pdfStorageKey = "";

  await withContractRasterBrowser(async (htmlToJpegPages) => {
    const raster = await htmlToJpegPages(html);
    if (!raster || raster.pageCount === 0) {
      throw new Error("raster_failed");
    }
    for (let i = 0; i < raster.pageCount; i += 1) {
      await saveScorpBinaryAtKey(
        engagementRevisionPageRelativePath(input.engagement.id, version, i + 1),
        "image/jpeg",
        raster.pages[i]!,
      );
    }
    const cropped = await cropJpegPagesForStack(raster.pages);
    stacked = await stackJpegPagesVertical(cropped);
    pdfStorageKey = await saveScorpBinaryAtKey(
      engagementRevisionStackedRelativePath(input.engagement.id, version),
      "image/jpeg",
      stacked,
    );
  });

  if (!stacked.length || !pdfStorageKey) {
    throw new Error("raster_failed");
  }

  const pdfSha256 = hashPdfBuffer(stacked);

  const revision = rewriteSameVersion
    ? await scorpDb.clientEngagementRevision.update({
        where: {
          engagementId_version: {
            engagementId: input.engagement.id,
            version,
          },
        },
        data: {
          paramsSnapshotJson: baseParams as object,
          paramsHash,
          pdfStorageKey,
          pdfSha256,
          generatedByUserId: input.userId,
          generatedAt: new Date(),
        },
      })
    : await scorpDb.clientEngagementRevision.create({
        data: {
          engagementId: input.engagement.id,
          version,
          paramsSnapshotJson: baseParams as object,
          paramsHash,
          pdfStorageKey,
          pdfSha256,
          generatedByUserId: input.userId,
        },
      });

  return {
    kind: "jpeg",
    revision: { version: revision.version, pdfSha256: revision.pdfSha256 },
    jpegUrl: portalEngagementMandatJpegUrl(input.engagement.id),
    stackedBuffer: stacked,
  };
}