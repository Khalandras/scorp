"use client";

import { useEffect } from "react";

export function MatterPresenceHeartbeat({ matterId }: { matterId: string }) {
  useEffect(() => {
    let cancelled = false;
    const ping = () => {
      if (cancelled) return;
      void fetch(`/api/portal/matters/${matterId}/presence`, { method: "POST" });
    };
    ping();
    const id = window.setInterval(ping, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [matterId]);
  return null;
}