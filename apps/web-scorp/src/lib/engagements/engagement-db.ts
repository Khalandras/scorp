import {
  getTemplate,
  resolveEngagementParams,
} from "@/lib/contracts/engagements/engagement-registry";
import { hashEngagementParams, hashPdfBuffer } from "@/lib/contracts/engagements/engagement-params-hash";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { renderEngagementDocument } from "@/lib/contracts/engagements/render-engagement-document";
import { htmlToPdfBuffer } from "@/lib/contracts/render-pdf";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";
import {
  ClientEngagementStatus,
  type ClientEngagement,
  scorpDb,
} from "@khalandras/db-scorp";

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
  return scorpDb.clientEngagement.update({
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
}

export async function generateEngagementRevision(input: {
  engagement: ClientEngagement;
  userId: string;
  force?: boolean;
  format?: "pdf" | "html";
}): Promise<
  | { kind: "html"; html: string }
  | { kind: "pdf"; buffer: Buffer; revision: { version: number; pdfSha256: string } }
  | { kind: "unchanged"; lastVersion: number }
> {
  const params = resolveEngagementParams(
    input.engagement.templateId,
    input.engagement.paramsJson as Record<string, unknown>,
  ) as EngagementParams;
  const paramsHash = hashEngagementParams(params);
  const html = renderEngagementDocument(input.engagement.templateId, params);

  if (input.format === "html") {
    return { kind: "html", html };
  }

  const last = await scorpDb.clientEngagementRevision.findFirst({
    where: { engagementId: input.engagement.id },
    orderBy: { version: "desc" },
  });
  if (!input.force && last && last.paramsHash === paramsHash) {
    return { kind: "unchanged", lastVersion: last.version };
  }

  const pdf = await htmlToPdfBuffer(html);
  const pdfSha256 = hashPdfBuffer(pdf);
  const version = (last?.version ?? 0) + 1;
  const relativeKey = `engagements/${input.engagement.id}/v${version}.pdf`;
  const pdfStorageKey = await saveScorpBinaryAtKey(relativeKey, "application/pdf", pdf);

  const revision = await scorpDb.clientEngagementRevision.create({
    data: {
      engagementId: input.engagement.id,
      version,
      paramsSnapshotJson: params as object,
      paramsHash,
      pdfStorageKey,
      pdfSha256,
      generatedByUserId: input.userId,
    },
  });

  return {
    kind: "pdf",
    buffer: pdf,
    revision: { version: revision.version, pdfSha256: revision.pdfSha256 },
  };
}