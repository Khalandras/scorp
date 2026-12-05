import { SentenceCalculatorWorkspace } from "@/components/portal/sentence/SentenceCalculatorWorkspace";
import { sentencePortalKicker } from "@/content/facade-sentence";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";
import { requireMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export default async function SentenceToolPage({
  searchParams,
}: {
  searchParams: Promise<{ matterId?: string }>;
}) {
  await requireMinRole(SiteRole.ASSISTANT);
  const { version } = loadSentenceCorpus();
  const sp = await searchParams;
  const matterId = sp.matterId?.trim() || undefined;

  return (
    <PortalPageFrame title="Calculateur de peine" kicker={sentencePortalKicker}>
      <SentenceCalculatorWorkspace matterId={matterId} corpusVersion={version} />
    </PortalPageFrame>
  );
}