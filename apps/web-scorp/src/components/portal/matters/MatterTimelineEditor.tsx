"use client";

import { useState } from "react";
import type { MatterEventType } from "@khalandras/db-scorp";
import { addMatterEvent, deleteMatterEvent, updateMatterEvent } from "@/app/actions";
import {
  MATTER_EVENT_HABITUAL,
  MATTER_EVENT_LABELS,
  MATTER_EVENT_MORE,
} from "@/lib/matter/matter-event-types";

type EventRow = {
  id: string;
  occurredAt: string;
  eventType: MatterEventType;
  label: string;
  description: string | null;
};

function toDatetimeLocalValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function EventTypeSelect({ name, defaultValue }: { name: string; defaultValue?: MatterEventType }) {
  return (
    <select name={name} defaultValue={defaultValue ?? "PROC_INTERROGATION"} className="w-full text-sm">
      <optgroup label="Parcours habituel">
        {MATTER_EVENT_HABITUAL.map((t) => (
          <option key={t} value={t}>
            {MATTER_EVENT_LABELS[t]}
          </option>
        ))}
      </optgroup>
      <optgroup label="Autres">
        {MATTER_EVENT_MORE.map((t) => (
          <option key={t} value={t}>
            {MATTER_EVENT_LABELS[t]}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

export function MatterTimelineEditor({
  matterId,
  events,
  canDelete,
  compact = false,
}: {
  matterId: string;
  events: EventRow[];
  canDelete: boolean;
  compact?: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const visible = compact ? events.slice(-5) : events;

  return (
    <section className="portal-card portal-card--holo p-6">
      <h2 className="text-lg text-[var(--scorp-gold)]">Fil d&apos;activité</h2>
      <p className="mt-1 text-xs text-[var(--scorp-muted)]">Chronologie du dossier. Corrigez une entrée si besoin.</p>
      <ul className="mt-4 space-y-3 text-sm text-[var(--scorp-muted)]">
        {visible.length === 0 ? <li>Aucun événement.</li> : null}
        {visible.map((ev) =>
          editingId === ev.id ? (
            <li key={ev.id} className="rounded border border-[var(--scorp-border)] p-3">
              <form
                action={updateMatterEvent.bind(null, ev.id)}
                className="flex flex-col gap-2"
                onSubmit={() => setEditingId(null)}
              >
                <input type="datetime-local" name="occurredAt" defaultValue={toDatetimeLocalValue(ev.occurredAt)} />
                <EventTypeSelect name="eventType" defaultValue={ev.eventType} />
                {ev.eventType === "OTHER" ? (
                  <input name="customLabel" defaultValue={ev.label} placeholder="Libellé personnalisé" required />
                ) : (
                  <input type="hidden" name="customLabel" value="" />
                )}
                <textarea name="description" rows={2} defaultValue={ev.description ?? ""} placeholder="Détail (optionnel)" />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="text-xs scorp-link">
                    Enregistrer
                  </button>
                  <button type="button" className="text-xs text-[var(--scorp-muted)]" onClick={() => setEditingId(null)}>
                    Annuler
                  </button>
                </div>
              </form>
            </li>
          ) : (
            <li key={ev.id} className="flex flex-wrap items-start justify-between gap-2">
              <span>
                <span className="text-white">{new Date(ev.occurredAt).toLocaleDateString("fr-FR")}</span> · {ev.label}
                {ev.description ? ` · ${ev.description}` : ""}
              </span>
              {!compact ? (
                <span className="flex shrink-0 gap-2 text-xs">
                  <button type="button" className="scorp-link" onClick={() => setEditingId(ev.id)}>
                    Modifier
                  </button>
                  {canDelete ? (
                    <form action={deleteMatterEvent.bind(null, ev.id)}>
                      <button type="submit" className="text-red-400/90">
                        Supprimer
                      </button>
                    </form>
                  ) : null}
                </span>
              ) : null}
            </li>
          ),
        )}
      </ul>
      {!compact ? (
        <form action={addMatterEvent.bind(null, matterId)} className="mt-4 flex flex-col gap-2 text-sm">
          <input type="datetime-local" name="occurredAt" />
          <EventTypeSelect name="eventType" />
          <input name="customLabel" placeholder="Si « Autre », libellé court" className="text-sm" />
          <textarea name="description" rows={2} placeholder="Détail (optionnel)" />
          <button type="submit" className="self-start text-xs scorp-link">
            Ajouter à la chronologie
          </button>
        </form>
      ) : null}
    </section>
  );
}