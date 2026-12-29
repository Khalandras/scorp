"use client";

import { useEffect, useState } from "react";
import {
  SCORP_CEF_HANDOFF_QUERY,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";
import { scorpSessionCookieNamesForClientClear } from "@/lib/portal/scorp-cef-client-cookie-clear";

/** Affiche l’état sessionStorage / URL pour la sonde tablette sans console F8. */
export function CefProbeClientStorage() {
  const [sessState, setSessState] = useState<string>("…");
  const [handoffState, setHandoffState] = useState<string>("…");
  const [cookieDocState, setCookieDocState] = useState<string>("…");

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const handoffInUrl = params.get(SCORP_CEF_HANDOFF_QUERY);
      setHandoffState(handoffInUrl ? `oui (${handoffInUrl.length} car.)` : "non");

      const raw = sessionStorage.getItem(SCORP_CEF_SESS_QUERY);
      if (!raw) {
        setSessState("absent");
      } else {
        setSessState(`oui (${raw.length} car.)`);
      }

      const names = scorpSessionCookieNamesForClientClear();
      const doc = document.cookie;
      const hit = names.filter((name) => doc.includes(`${name}=`));
      if (!doc.trim()) {
        setCookieDocState("aucun (HttpOnly invisible si profil lax)");
      } else if (hit.length) {
        setCookieDocState(`visible: ${hit.join(", ")}`);
      } else {
        setCookieDocState("autres cookies seulement");
      }
    } catch {
      setSessState("illisible");
      setHandoffState("illisible");
      setCookieDocState("illisible");
    }
  }, []);

  return (
    <>
      <h2 className="mt-6 font-display text-sm uppercase tracking-wide text-[var(--scorp-muted)]">
        Lecture client (tablette)
      </h2>
      <dl className="mt-3 space-y-3 font-mono text-xs">
        <div>
          <dt className="text-[var(--scorp-muted)]">sessionStorage {SCORP_CEF_SESS_QUERY}</dt>
          <dd>{sessState}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">URL {SCORP_CEF_HANDOFF_QUERY}</dt>
          <dd>{handoffState}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">document.cookie (session)</dt>
          <dd>{cookieDocState}</dd>
        </div>
      </dl>
    </>
  );
}