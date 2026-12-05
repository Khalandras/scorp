"use client";

import { useState } from "react";
import { updateMatterIdentity } from "@/app/actions";

export function MatterIdentityEdit({
  matterId,
  title,
  number,
  titleLocked,
  canEditNumber,
}: {
  matterId: string;
  title: string;
  number: string;
  titleLocked: boolean;
  canEditNumber: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="text-xs scorp-link" onClick={() => setOpen(true)}>
        Modifier titre / réf.
      </button>
    );
  }
  return (
    <form action={updateMatterIdentity.bind(null, matterId)} className="mt-2 space-y-2 border-t border-[var(--scorp-border)] pt-2 text-sm">
      <input name="title" defaultValue={title} className="w-full" required />
      {canEditNumber ? (
        <input name="number" defaultValue={number} className="w-full font-mono text-xs" pattern="SCORP-\\d{4}-\\d{4}" />
      ) : (
        <p className="text-xs text-[var(--scorp-muted)]">Réf. {number}</p>
      )}
      <label className="flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
        <input type="checkbox" name="titleLocked" defaultChecked={titleLocked} />
        Figer l&apos;intitulé
      </label>
      <div className="flex gap-2">
        <button type="submit" className="scorp-link text-xs">
          Enregistrer
        </button>
        <button type="button" className="text-xs text-[var(--scorp-muted)]" onClick={() => setOpen(false)}>
          Fermer
        </button>
      </div>
    </form>
  );
}
