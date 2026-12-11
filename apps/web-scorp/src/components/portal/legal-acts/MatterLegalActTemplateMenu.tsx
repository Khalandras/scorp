"use client";

import Link from "next/link";
import { useState } from "react";

type Item = { id: string; title: string };

export function MatterLegalActTemplateMenu({
  matterId,
  templates,
  label,
}: {
  matterId: string;
  templates: Item[];
  label: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        className="text-[var(--scorp-gold)] underline"
        onClick={() => setOpen((v) => !v)}
      >
        {label}
      </button>
      {open ? (
        <ul className="absolute right-0 z-10 mt-1 max-h-64 w-56 overflow-y-auto rounded border border-[var(--scorp-border)] bg-[#121218] py-1 text-xs shadow-lg">
          {templates.map((t) => (
            <li key={t.id}>
              <Link
                href={`/portal/tools/legal-acts/new?templateKey=${encodeURIComponent(t.id)}&matterId=${encodeURIComponent(matterId)}`}
                className="block px-3 py-2 text-white hover:bg-white/5"
                onClick={() => setOpen(false)}
              >
                {t.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}