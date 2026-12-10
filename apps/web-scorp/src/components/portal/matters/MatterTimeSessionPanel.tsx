"use client";

import { useCallback, useEffect, useState } from "react";

type Session = {
  id: string;
  kind: string;
  startedAt: string;
};

export function MatterTimeSessionPanel({ matterId }: { matterId: string }) {
  const [session, setSession] = useState<Session | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/portal/matters/${matterId}/time-sessions`);
    if (!res.ok) return;
    const data = (await res.json()) as { session: Session | null };
    setSession(data.session);
  }, [matterId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!session) {
      setElapsed(0);
      return;
    }
    const start = new Date(session.startedAt).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [session]);

  async function start(kind: "GAV" | "AUDIENCE" | "PROCES") {
    setBusy(true);
    const res = await fetch(`/api/portal/matters/${matterId}/time-sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", kind }),
    });
    setBusy(false);
    if (res.ok) void refresh();
  }

  async function stop() {
    if (!session) return;
    setBusy(true);
    await fetch(`/api/portal/matters/${matterId}/time-sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "close", sessionId: session.id }),
    });
    setBusy(false);
    setSession(null);
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="portal-card p-4 text-sm">
      <p className="text-xs uppercase tracking-wide text-[var(--scorp-gold)]">Chronomètre dossier</p>
      {session ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="font-portal-mono text-lg text-white">
            {session.kind} · {mm}:{ss}
          </span>
          <button type="button" className="scorp-btn-secondary px-2 py-1 text-xs" disabled={busy} onClick={() => void stop()}>
            Clôturer
          </button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {(["GAV", "AUDIENCE", "PROCES"] as const).map((k) => (
            <button
              key={k}
              type="button"
              disabled={busy}
              className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-white hover:border-[var(--scorp-gold)]"
              onClick={() => void start(k)}
            >
              {k}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}