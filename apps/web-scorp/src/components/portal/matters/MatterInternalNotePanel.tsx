"use client";

import { useCallback, useEffect, useState } from "react";

type Note = {
  id: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  author: { profile: { displayName: string } | null };
};

export function MatterInternalNotePanel({ matterId }: { matterId: string }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/matters/${matterId}/internal-notes`);
    if (!res.ok) return;
    const data = (await res.json()) as { notes: Note[] };
    setNotes(data.notes ?? []);
  }, [matterId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    await fetch(`/api/portal/matters/${matterId}/internal-notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: content.trim() }),
    });
    setContent("");
    void load();
  }

  return (
    <div className="portal-card border-l-2 border-[var(--scorp-gold)]/40 p-4 text-sm">
      <p className="text-xs uppercase tracking-wide text-[var(--scorp-gold)]">Marge interne S·CORP.</p>
      <form className="mt-2 flex flex-col gap-2" onSubmit={submit}>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} className="scorp-field text-xs" />
        <button type="submit" className="scorp-btn-secondary self-start px-2 py-1 text-xs">
          Ajouter
        </button>
      </form>
      <ul className="mt-3 space-y-2">
        {notes.map((n) => (
          <li key={n.id} className="rounded border border-white/10 p-2 text-xs">
            <p className="text-[var(--scorp-muted)]">{n.author.profile?.displayName ?? "Cabinet"}</p>
            <p className="mt-1 whitespace-pre-wrap text-white">{n.content}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}