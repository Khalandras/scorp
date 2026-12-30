import { notFound } from "next/navigation";
import { EngagementMandatPublicPreview } from "@/components/portal/engagements/EngagementMandatPublicPreview";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { getTemplate, readEngagementMarkdown, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { listEngagementSectionTitles } from "@/lib/contracts/engagements/engagement-markdown-html";
import { interpolateEngagementTemplate } from "@/lib/contracts/engagements/engagement-interpolate";
import { engagementTemplateVars } from "@/lib/contracts/engagements/engagement-template-vars";
import { buildMandatPublicPreviewSummary } from "@/lib/engagements/engagement-mandat-public-summary";
import {
  isEngagementPreviewInviteActive,
  publicEngagementMandatPreviewUrl,
} from "@/lib/engagements/engagement-preview-invite";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";
import { scorpDb } from "@khalandras/db-scorp";

type Props = { params: Promise<{ token: string }> };

export const metadata = {
  robots: { index: false, follow: false },
  title: "Aperçu mandat",
};

export default async function EngagementMandatPreviewPage({ params }: Props) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const invite = await scorpDb.clientEngagementPreviewInvite.findUnique({
    where: { token },
    include: {
      engagement: {
        select: {
          title: true,
          clientLabel: true,
          templateId: true,
          paramsJson: true,
          status: true,
          updatedAt: true,
        },
      },
    },
  });
  if (!invite?.engagement || !isEngagementPreviewInviteActive(invite)) {
    notFound();
  }

  const eng = invite.engagement;
  const template = getTemplate(eng.templateId);
  const paramsResolved = resolveEngagementParams(eng.templateId, eng.paramsJson as Record<string, unknown>);
  const ref =
    String(paramsResolved.contractDate).replace(/-/g, "") +
    "-" +
    String(eng.templateId).slice(0, 8).toUpperCase();
  const headline = eng.clientLabel?.trim() || eng.title;
  const base = scorpPublicBaseUrl();
  const engagementParams = paramsResolved as EngagementParams;
  const md = readEngagementMarkdown(eng.templateId);
  const { vars, modules } = engagementTemplateVars(engagementParams, template.documentTitle);
  const interpolated = interpolateEngagementTemplate(md, vars, modules);
  const sectionTitles = listEngagementSectionTitles(interpolated);
  const summary = buildMandatPublicPreviewSummary(engagementParams, sectionTitles);

  return (
    <EngagementMandatPublicPreview
      summary={summary}
      meta={{
        token,
        headline,
        documentTitle: template.documentTitle,
        templateId: eng.templateId,
        reference: ref,
        status: eng.status,
        updatedAtIso: eng.updatedAt.toISOString(),
        shareUrl: publicEngagementMandatPreviewUrl(token, base),
      }}
    />
  );
}