import { cookies } from "next/headers";
import { SentenceCalculatorWorkspace } from "@/components/portal/sentence/SentenceCalculatorWorkspace";
import { sentencePortalKicker } from "@/content/facade-sentence";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function SentenceToolPage({
  searchParams,
}: {
  searchParams: Promise<{ matterId?: string; corpus?: string; infractionId?: string }>;
}) {
  await requireMinRole(SiteRole.ASSISTANT);
  const sp = await searchParams;
  const matterId = sp.matterId?.trim() || undefined;
  const initialInfractionId = sp.infractionId?.trim() || undefined;
  const cookieStore = await cookies();
  let matterCorpus: string | null = null;
  if (matterId) {
    const matter = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { legalCorpusKey: true },
    });
    matterCorpus = matter?.legalCorpusKey ?? null;
  }
  const legalCorpusKey = resolveCorpusKey({
    queryCorpus: sp.corpus,
    cookieCorpus: cookieStore.get(corpusCookieName())?.value,
    matterCorpus,
  });
  const { version } = loadSentenceCorpus(legalCorpusKey);

  return (
    <PortalPageFrame title="Calculateur de peine" kicker={sentencePortalKicker}>
      <SentenceCalculatorWorkspace
        matterId={matterId}
        corpusVersion={version}
        legalCorpusKey={legalCorpusKey}
        initialInfractionId={initialInfractionId}
      />
    </PortalPageFrame>
  );
}