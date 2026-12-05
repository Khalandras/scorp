import type { HumaneMandateParams } from "@/lib/contracts/mandates/humane-mandate-params";
import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { renderEngagementDocument } from "@/lib/contracts/engagements/render-engagement-document";

export function renderHumaneMandateHtml(params: HumaneMandateParams): string {
  const resolved = resolveEngagementParams("humane_labs", params);
  return renderEngagementDocument("humane_labs", resolved);
}