"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import { haystackIncludes } from "@/lib/portal/search-normalize";

const POLL_MS = 8000;

function mergeThreadRows(prev: InboxThreadRow[], next: InboxThreadRow[]): InboxThreadRow[] {
  const map = new Map(prev.map((t) => [t.id, t]));
  for (const t of next) map.set(t.id, t);
  return [...map.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export type InboxThreadRow = {
  id: string;
  title: string;
  status: string;
  source: string;
  updatedAt: string;
  publicSenderName: string | null;
};

export function InboxThreadsList({
  initialThreads,
}: {
  initialThreads: InboxThreadRow[];
}) {
  const [threads, setThreads] = useState(initialThreads);
  const [q, setQ] = useState("");

  const poll = useCallback(async () => {
    const res = await fetch("/api/portal/inbox/threads", { credentials: "include" });
    if (!res.ok) return;
    const data = (await res.json()) as { threads: InboxThreadRow[] };
    setThreads((prev) => mergeThreadRows(prev, data.threads));
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      void poll();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [poll]);

  const filtered = useMemo(() => {
    if (!q.trim()) return threads;
    return threads.filter((t) =>
      haystackIncludes([t.title, t.publicSenderName ?? "", t.status].join(" "), q),
    );
  }, [threads, q]);

  return (
    <div className="space-y-4">
      <LiveSearchInput
        value={q}
        onChange={setQ}
        matchCount={filtered.length}
        totalCount={threads.length}
        placeholder="Sujet, participant…"
      />
      <ul className="divide-y divide-white/10 rounded border border-white/10">
        {filtered.length === 0 ? (
          <li className="p-6 text-sm text-[var(--scorp-muted)]">Aucun fil.</li>
        ) : (
          filtered.map((t) => (
            <li key={t.id} className="p-4 hover:bg-white/[0.03]">
              <Link href={`/portal/inbox/${t.id}`} className="scorp-link block font-medium text-white">
                {t.title}
              </Link>
              <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                {t.status}
                {t.source === "PUBLIC_FORM" ? " · vitrine" : " · portail"}
                {t.publicSenderName ? ` · ${t.publicSenderName}` : ""} ·{" "}
                {new Date(t.updatedAt).toLocaleString("fr-FR")}
              </p>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}