"use client";

import { useEffect } from "react";
import { PORTAL_ALERTS_REFRESH_EVENT } from "@/lib/portal/portal-nav-badges";

/** Éteint l'alerte une fois la page réellement affichée, pas au préchargement. */
export function ClientActSeen({ actId }: { actId: string }) {
  useEffect(() => {
    void fetch(`/api/portal/client-acts/${actId}/seen`, { method: "POST" })
      .then((res) => {
        if (res.ok) window.dispatchEvent(new Event(PORTAL_ALERTS_REFRESH_EVENT));
      })
      .catch(() => {});
  }, [actId]);
  return null;
}
