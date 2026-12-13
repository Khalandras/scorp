import { notFound } from "next/navigation";
import { EngagementMandatPreviewFrame } from "@/components/portal/engagements/EngagementMandatPreviewFrame";
import { isEngagementPreviewInviteActive } from "@/lib/engagements/engagement-preview-invite";
import { scorpDb } from "@khalandras/db-scorp";

type Props = { params: Promise<{ token: string }> };

export const metadata = {
  robots: { index: false, follow: false },
  title: "Aperçu mandat · S·CORP",
};

export default async function EngagementMandatPreviewPage({ params }: Props) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const invite = await scorpDb.clientEngagementPreviewInvite.findUnique({
    where: { token },
    include: {
      engagement: { select: { title: true, clientLabel: true } },
    },
  });
  if (!invite?.engagement || !isEngagementPreviewInviteActive(invite)) {
    notFound();
  }

  const headline = invite.engagement.clientLabel?.trim() || invite.engagement.title;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 text-neutral-900">
      <header className="space-y-1 border-b border-neutral-200 pb-4">
        <p className="text-xs uppercase tracking-widest text-amber-800">S·CORP · lecture seule</p>
        <h1 className="text-xl font-semibold">{headline}</h1>
        <p className="text-sm text-neutral-600">
          Brouillon en cours de rédaction. L&apos;aperçu se met à jour automatiquement.
        </p>
      </header>
      <EngagementMandatPreviewFrame token={token} />
    </main>
  );
}