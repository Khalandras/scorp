import { addPoliceReport } from "@/app/actions";
import { MatterAnalysisView } from "@/components/portal/matters/MatterAnalysisView";
import { MatterReportEvidenceForm } from "@/components/portal/matters/MatterReportEvidenceForm";

type ReportRow = {
  id: string;
  title: string;
  analysis: { structured: unknown } | null;
  attachments: { id: string; side: string; storageKey: string; caption: string | null }[];
};

export function MatterPoliceReportSection({
  matterId,
  legalCorpusKey,
  reports,
  showForm = true,
}: {
  matterId: string;
  legalCorpusKey: string;
  reports: ReportRow[];
  showForm?: boolean;
}) {
  return (
    <>
      {showForm ? (
        <section className="portal-card portal-card--holo p-6">
          <h2 className="text-lg text-[var(--scorp-gold)]">Procès-verbal / rapport police</h2>
          <form action={addPoliceReport.bind(null, matterId)} className="mt-4 flex flex-col gap-3">
            <input name="title" placeholder="Objet" defaultValue="Procès-verbal LSPD" />
            <textarea name="rawText" rows={8} placeholder="Coller le rapport ici" required />
            <button type="submit" className="self-start rounded bg-[var(--scorp-gold)] px-4 py-2 text-sm text-black">
              Analyser
            </button>
          </form>
        </section>
      ) : null}
      {reports.map((r) => (
        <section key={r.id} className="portal-card portal-card--holo mt-6 p-6">
          <h3 className="font-medium text-white">{r.title}</h3>
          {r.analysis ? (
            <div className="mt-4 space-y-4 text-sm text-[var(--scorp-muted)]">
              <MatterAnalysisView
                structured={r.analysis.structured as object}
                legalCorpusKey={legalCorpusKey}
              />
            </div>
          ) : null}
          {r.attachments.length > 0 ? (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {r.attachments.map((a) => (
                <li key={a.id} className="text-xs">
                  <img
                    src={`/api/portal/matters/${matterId}/evidence/${a.id}`}
                    alt={a.caption ?? a.side}
                    className="max-h-48 w-full rounded border border-[var(--scorp-border)] object-contain"
                  />
                  <p className="mt-1 text-[var(--scorp-muted)]">
                    {a.side === "DEFENSE" ? "Défense" : "Charge"}
                    {a.caption ? ` · ${a.caption}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
          <MatterReportEvidenceForm matterId={matterId} reportId={r.id} />
        </section>
      ))}
    </>
  );
}