import { MatterPinsSection } from "@/components/portal/matters/MatterPinsSection";
import { MatterTimelineEditor } from "@/components/portal/matters/MatterTimelineEditor";

type Props = {
  matterId: string;
  legalCorpusKey: string;
  nextDeadlineAt: Date | null;
  events: {
    id: string;
    occurredAt: Date;
    eventType: import("@khalandras/db-scorp").MatterEventType;
    label: string;
    description: string | null;
  }[];
  pins: Parameters<typeof MatterPinsSection>[0]["pins"];
  lastReportTitle: string | null;
  canDeleteTimeline: boolean;
};

export function MatterOverviewSection({
  matterId,
  legalCorpusKey,
  nextDeadlineAt,
  events,
  pins,
  lastReportTitle,
  canDeleteTimeline,
}: Props) {
  const urgent =
    nextDeadlineAt &&
    nextDeadlineAt.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000 &&
    nextDeadlineAt.getTime() > Date.now();

  return (
    <div className="space-y-6">
      {nextDeadlineAt ? (
        <div
          className={`portal-card portal-card--holo border-l-2 p-4 text-sm ${
            urgent ? "border-l-[var(--scorp-gold)]" : "border-l-[var(--portal-border)]"
          }`}
        >
          <p className="portal-signal-label">Prochaine échéance</p>
          <p className="mt-1 text-white">{nextDeadlineAt.toLocaleString("fr-FR")}</p>
          {urgent ? <p className="mt-1 text-xs text-[var(--scorp-gold)]">Dans moins de 7 jours</p> : null}
        </div>
      ) : null}
      {lastReportTitle ? (
        <p className="text-sm text-[var(--scorp-muted)]">
          Dernier rapport analysé : <span className="text-white">{lastReportTitle}</span>
        </p>
      ) : null}
      <MatterTimelineEditor
        matterId={matterId}
        canDelete={canDeleteTimeline}
        events={events.map((ev) => ({
          id: ev.id,
          occurredAt: ev.occurredAt.toISOString(),
          eventType: ev.eventType,
          label: ev.label,
          description: ev.description,
        }))}
      />
      <MatterPinsSection
        matterId={matterId}
        pins={pins}
        legalCorpusKey={legalCorpusKey}
        compact
      />
    </div>
  );
}