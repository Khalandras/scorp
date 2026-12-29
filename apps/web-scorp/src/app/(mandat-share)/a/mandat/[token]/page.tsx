import { notFound } from "next/navigation";
import { EngagementMandatPublicPreview } from "@/components/portal/engagements/EngagementMandatPublicPreview";
import { getTemplate, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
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

  return (
    <EngagementMandatPublicPreview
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