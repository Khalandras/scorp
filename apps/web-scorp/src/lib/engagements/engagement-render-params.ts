import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import {
  type EngagementParams,
  engagementSignatureFontFamilies,
} from "@/lib/contracts/engagements/engagement-params-base";
import { resolveUserSignatureBlock } from "@/lib/contracts/contract-signature-html";
import { scorpDb } from "@khalandras/db-scorp";

export type EngagementRenderOptions = {
  userId?: string;
  engagementId?: string;
};

export { engagementSignatureFontFamilies };

/** Champs injectés au rendu, exclus du hash de révision. */
export function engagementParamsForHash(params: EngagementParams): EngagementParams {
  const copy = { ...params } as Record<string, unknown>;
  delete copy.cabinetSignatureHtml;
  delete copy.cabinetSignatureFont;
  return copy as EngagementParams;
}

export async function resolveEngagementParamsForRender(
  templateId: string,
  paramsInput: Record<string, unknown>,
  opts?: EngagementRenderOptions,
): Promise<EngagementParams> {
  const params = resolveEngagementParams(templateId, paramsInput) as EngagementParams;
  const out: EngagementParams = { ...params };

  if (opts?.userId) {
    const user = await scorpDb.user.findUnique({
      where: { id: opts.userId },
      include: { profile: true },
    });
    const cabinetFont = user?.profile?.signatureFont?.trim() || "Caveat";
    out.cabinetSignatureFont = cabinetFont;

    const cabinetHtml = await resolveUserSignatureBlock(opts.userId, { role: "employer" });
    if (cabinetHtml.trim()) {
      out.cabinetSignatureHtml = cabinetHtml;
    }
  }

  return out;
}