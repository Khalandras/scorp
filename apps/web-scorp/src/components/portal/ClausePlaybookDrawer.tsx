"use client";

import { useState } from "react";

const CLAUSES = [
  { id: "confidentialite", label: "Confidentialité renforcée", text: "Les parties s'engagent à ne pas divulguer..." },
  { id: "for", label: "For juridique", text: "Tout litige relève des juridictions de San Andreas." },
];

export function ClausePlaybookDrawer({ onInsert }: { onInsert?: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="text-xs">
      <button type="button" className="text-[var(--scorp-gold)]" onClick={() => setOpen((v) => !v)}>
        Playbook clauses
      </button>
      {open ? (
        <ul className="portal-card mt-2 max-h-48 space-y-2 overflow-y-auto p-3">
          {CLAUSES.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="text-left text-white hover:text-[var(--scorp-gold)]"
                onClick={() => onInsert?.(c.text)}
              >
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}