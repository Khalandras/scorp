"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type ThreadRow = {
  id: string;
  title: string;
  status: string;
  updatedAt: string;
};

const POLL_MS = 5000;

function mergeThreadsById(prev: ThreadRow[], next: ThreadRow[]): ThreadRow[] {
  const map = new Map(prev.map((t) => [t.id, t]));
  for (const t of next) map.set(t.id, t);
  return [...map.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

type Props = {
  matterId?: string;
  organizationId?: string;
  clientRecordId?: string;
  title?: string;
  allowCreate?: boolean;
  newThreadTitle?: string;
};

export function InboxThreadPanel({
  matterId,
  organizationId,
  clientRecordId,
  title = "Échanges",
  allowCreate = true,
  newThreadTitle = "Message au cabinet",
}: Props) {
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [body, setBody] = useState("");

  const qs = new URLSearchParams();
  if (matterId) qs.set("matterId", matterId);
  if (organizationId) qs.set("organizationId", organizationId);
  if (clientRecordId) qs.set("clientRecordId", clientRecordId);

  const query = qs.toString();

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/portal/inbox/threads?${query}`);
    if (res.ok) {
      const data = (await res.json()) as { threads: ThreadRow[] };
      setThreads(data.threads);
    }
    setLoading(false);
  }, [query]);

  const loadSilent = useCallback(async () => {
    const res = await fetch(`/api/portal/inbox/threads?${query}`);
    if (!res.ok) return;
    const data = (await res.json()) as { threads: ThreadRow[] };
    setThreads((prev) => mergeThreadsById(prev, data.threads));
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      void loadSilent();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [loadSilent]);

  async function createThread() {
    if (!body.trim()) return;
    setMessage(null);
    const res = await fetch("/api/portal/inbox/threads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newThreadTitle,
        message: body,
        matterId,
        organizationId,
        clientRecordId,
      }),
    });
    if (!res.ok) {
      setMessage("Envoi impossible.");
      return;
    }
    const data = (await res.json()) as { threadId: string };
    setBody("");
    setComposeOpen(false);
    await load();
    window.location.href = `/portal/inbox/${data.threadId}`;
  }

  return (
    <section className="portal-card space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-white">{title}</h2>
        {allowCreate && (
          <button
            type="button"
            className="text-xs rounded border border-white/20 px-3 py-1 text-white hover:bg-white/5"
            onClick={() => setComposeOpen((v) => !v)}
          >
            Nouveau message
          </button>
        )}
      </div>
      {composeOpen && (
        <div className="space-y-2 rounded border border-white/10 p-4">
          <textarea
            className="scorp-field w-full"
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Votre message…"
          />
          {message && <p className="text-sm text-red-300">{message}</p>}
          <button type="button" className="scorp-btn-primary text-sm" onClick={() => void createThread()}>
            Envoyer
          </button>
        </div>
      )}
      {loading ? (
        <p className="text-sm text-[var(--scorp-muted)]">Chargement…</p>
      ) : threads.length === 0 ? (
        <p className="text-sm text-[var(--scorp-muted)]">Aucun échange pour l&apos;instant.</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {threads.map((t) => (
            <li key={t.id} className="py-3">
              <Link href={`/portal/inbox/${t.id}`} className="scorp-link block text-sm text-white">
                {t.title}
              </Link>
              <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                {t.status} · {new Date(t.updatedAt).toLocaleString("fr-FR")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}