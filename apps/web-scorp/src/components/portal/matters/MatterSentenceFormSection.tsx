import { SentenceCalculatorWorkspace } from "@/components/portal/sentence/SentenceCalculatorWorkspace";
import { sentenceMatterKicker } from "@/content/facade-sentence";

export function MatterSentenceFormSection({
  matterId,
  corpusVersion,
  legalCorpusKey,
}: {
  matterId: string;
  corpusVersion: string;
  legalCorpusKey: string;
}) {
  return (
    <section className="portal-card portal-card--holo p-6">
      <h2 className="text-lg text-[var(--scorp-gold)]">Simulation pénale</h2>
      <p className="mt-1 text-xs text-[var(--scorp-muted)]">
        {sentenceMatterKicker}
      </p>
      <div className="mt-4">
        <SentenceCalculatorWorkspace
          matterId={matterId}
          corpusVersion={corpusVersion}
          legalCorpusKey={legalCorpusKey}
          embedded
        />
      </div>
    </section>
  );
}