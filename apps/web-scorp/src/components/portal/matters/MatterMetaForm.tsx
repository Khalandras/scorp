import { updateMatterMeta } from "@/app/actions";
import { matterStatusLabel } from "@/lib/matter-labels";
import type { MatterStatus } from "@khalandras/db-scorp";

type CorpusOption = { corpusKey: string; label: string };

type Props = {
  matterId: string;
  title: string;
  number: string;
  canEditNumber: boolean;
  status: MatterStatus;
  procedureHint: string | null;
  nextDeadlineAt: Date | null;
  openedAt: Date;
  titleLocked: boolean;
  factsAt: Date | null;
  legalCorpusKey: string | null;
  corpora: CorpusOption[];
};

export function MatterMetaForm({
  matterId,
  title,
  number,
  canEditNumber,
  status,
  procedureHint,
  nextDeadlineAt,
  openedAt,
  titleLocked,
  factsAt,
  legalCorpusKey,
  corpora,
}: Props) {
  return (
    <details className="portal-card portal-card--holo text-sm open:p-4">
      <summary className="cursor-pointer px-4 py-3 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]">
        Métadonnées du dossier
      </summary>
      <form action={updateMatterMeta.bind(null, matterId)} className="mt-2 space-y-3 border-t border-[var(--scorp-border)] pt-4">
        <input name="title" defaultValue={title} placeholder="Intitulé" className="w-full" />
        {canEditNumber ? (
          <input name="number" defaultValue={number} placeholder="SCORP-2026-1234" className="w-full font-mono text-xs" />
        ) : (
          <p className="text-xs text-[var(--scorp-muted)]">Réf. {number}</p>
        )}
        <label className="flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
          <input type="checkbox" name="titleLocked" defaultChecked={titleLocked} />
          Figer l&apos;intitulé (pas de recalcul auto après pin / PV)
        </label>
        <select name="status" defaultValue={status} className="w-auto">
          {(Object.keys(matterStatusLabel) as MatterStatus[]).map((k) => (
            <option key={k} value={k}>
              {matterStatusLabel[k]}
            </option>
          ))}
        </select>
        <input
          name="procedureHint"
          defaultValue={procedureHint ?? ""}
          placeholder="Indication procédure"
          className="w-full"
        />
        <label className="block text-xs text-[var(--scorp-muted)]">
          Édition du code (bibliothèque + barème)
          <select
            name="legalCorpusKey"
            defaultValue={legalCorpusKey ?? ""}
            className="mt-1 w-full"
          >
            <option value="">Préférence collaborateur (cookie)</option>
            {corpora.map((c) => (
              <option key={c.corpusKey} value={c.corpusKey}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Date d&apos;ouverture (recale les présences commis si vous l&apos;ajustez)
          <input
            type="datetime-local"
            name="openedAt"
            defaultValue={toLocalInput(openedAt)}
            className="mt-1 w-full"
          />
        </label>
        <label className="block text-xs text-[var(--scorp-muted)]">
          Date des faits ou arrestation (pour le titre auto)
          <input
            type="datetime-local"
            name="factsAt"
            defaultValue={factsAt ? toLocalInput(factsAt) : ""}
            className="mt-1 w-full"
          />
        </label>
        <input
          type="datetime-local"
          name="nextDeadlineAt"
          defaultValue={nextDeadlineAt ? toLocalInput(nextDeadlineAt) : ""}
        />
        <button type="submit" className="text-xs scorp-link">
          Enregistrer
        </button>
      </form>
    </details>
  );
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}