import { publishEvaluation } from "@/app/actions";
import {
  parseSentenceOutput,
  SentenceResultDisplay,
} from "@/components/portal/matters/SentenceResultDisplay";

type EvaluationRow = {
  id: string;
  createdAt: Date;
  publishedToClient: boolean;
  output: unknown;
};

export function MatterEvaluationsSection({
  evaluations,
  staff,
  canPublish,
}: {
  evaluations: EvaluationRow[];
  staff: boolean;
  canPublish: boolean;
}) {
  const visible = evaluations.filter((ev) => ev.publishedToClient || staff);
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((ev) => {
        const parsed = parseSentenceOutput(ev.output);
        return (
          <section key={ev.id} className="portal-card portal-card--holo mt-6 p-6 text-sm">
            <h3 className="text-[var(--scorp-gold)]">
              {parsed?.kind === "v3" || parsed?.kind === "v2global"
                ? "Simulation"
                : "Évaluation"}{" "}
              du {ev.createdAt.toLocaleDateString("fr-FR")}
            </h3>
            <div className="mt-3">
              {parsed ? (
                <SentenceResultDisplay parsed={parsed} clientView={!staff} />
              ) : (
                <p className="text-[var(--scorp-muted)]">Format d’évaluation non lisible.</p>
              )}
            </div>
            {staff && !ev.publishedToClient && canPublish ? (
              <form action={publishEvaluation.bind(null, ev.id)} className="mt-3">
                <button type="submit" className="text-xs scorp-link">
                  Publier au client
                </button>
              </form>
            ) : null}
          </section>
        );
      })}
    </>
  );
}