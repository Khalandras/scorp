"use client";

import { useEffect, useState, useTransition } from "react";
import { findSimilarClients, searchClients } from "@/app/actions";

type ClientHit = { id: string; displayName: string };

type Props = {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
  onPickClient?: (id: string, displayName: string) => void;
};

export function ClientNameField({
  name = "displayName",
  defaultValue = "",
  required,
  placeholder = "Nom de la personne assistée",
  onPickClient,
}: Props) {
  const [value, setValue] = useState(defaultValue);
  const [hits, setHits] = useState<ClientHit[]>([]);
  const [dupes, setDupes] = useState<ClientHit[]>([]);
  const [pickedId, setPickedId] = useState("");
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (value.trim().length < 2) {
      setHits([]);
      setDupes([]);
      return;
    }
    const t = window.setTimeout(() => {
      startTransition(async () => {
        const [similar, suggestions] = await Promise.all([
          findSimilarClients(value),
          searchClients(value),
        ]);
        setDupes(similar);
        setHits(suggestions.filter((s) => s.displayName.toLowerCase() !== value.toLowerCase()));
      });
    }, 280);
    return () => window.clearTimeout(t);
  }, [value]);

  function pick(hit: ClientHit) {
    setValue(hit.displayName);
    setPickedId(hit.id);
    setHits([]);
    setDupes([]);
    onPickClient?.(hit.id, hit.displayName);
  }

  return (
    <div className="space-y-2">
      <input
        name={pickedId ? undefined : name}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setPickedId("");
        }}
        required={required && !pickedId}
        placeholder={placeholder}
        className="w-full"
        autoComplete="off"
      />
      {pickedId ? <input type="hidden" name="clientRecordId" value={pickedId} /> : null}

      {dupes.length > 0 && !pickedId ? (
        <HomonymWarning dupes={dupes} onPick={pick} value={value} />
      ) : null}

      {hits.length > 0 && !pickedId ? (
        <ul className="rounded border border-[var(--scorp-border)] bg-black/40 text-sm">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left hover:bg-white/5"
                onClick={() => pick(h)}
              >
                {h.displayName}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function HomonymWarning({
  dupes,
  onPick,
  value,
}: {
  dupes: ClientHit[];
  onPick: (h: ClientHit) => void;
  value: string;
}) {
  return (
    <div className="rounded border border-amber-600/50 bg-amber-950/30 p-3 text-sm">
      <p className="text-amber-200">Une fiche existe déjà pour ce nom.</p>
      <ul className="mt-2 space-y-1">
        {dupes.map((d) => (
          <li key={d.id}>
            <button type="button" className="scorp-link text-xs" onClick={() => onPick(d)}>
              Utiliser {d.displayName}
            </button>
          </li>
        ))}
      </ul>
      <label className="mt-2 flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
        <input type="checkbox" name="forceNewClient" />
        Créer une nouvelle fiche « {value} »
      </label>
    </div>
  );
}
