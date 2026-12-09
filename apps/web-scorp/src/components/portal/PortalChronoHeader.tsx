"use client";

import { useCallback, useEffect, useState } from "react";

type Session = { id: string; startedAt: string; matterId?: string };

export function PortalChronoHeader() {
  const [session, setSession] = useState<Session | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/time-sessions/active");
      if (!res.ok) return;
      const data = (await res.json()) as { session: Session | null };
      setSession(data.session);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(id);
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

  if (!session) return null;

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <span className="font-portal-mono text-[10px] tabular-nums text-[var(--scorp-gold)]">
      Chrono {mm}:{ss}
    </span>
  );
}