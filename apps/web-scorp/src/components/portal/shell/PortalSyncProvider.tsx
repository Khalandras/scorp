"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  classifyPortalPollFailure,
  portalAuthedFetch,
  readPortalJsonBody,
} from "@/lib/portal/portal-authed-fetch";
import { portalIsDirty } from "@/lib/portal/portal-dirty-hold";
import {
  LEDGER_POLL_MS,
  PORTAL_POLL_MS,
  portalSyncScheduler,
} from "@/lib/portal/portal-sync-scheduler";
import { PORTAL_LIVE_RESYNC_EVENT } from "@/lib/portal/portal-live-resync";
import { PortalSyncMicroHud, type PortalSyncHudCode } from "@/components/portal/shell/PortalSyncMicroHud";

export function PortalSyncProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [hud, setHud] = useState<PortalSyncHudCode>(null);
  const sessionFails = useRef(0);

  const lane = pathname.startsWith("/ledger") ? "ledger" : "portal";

  const portalTick = useCallback(async () => {
    if (portalIsDirty()) return;
    const urls: string[] = [];
    const since = encodeURIComponent(new Date(Date.now() - 60_000).toISOString());
    if (pathname.startsWith("/portal/matters")) {
      urls.push(`/api/portal/matters/delta?since=${since}`);
    }
    if (pathname.startsWith("/portal/inbox")) {
      urls.push(`/api/portal/inbox/delta?since=${since}`);
    }
    if (urls.length === 0) return;

    for (const url of urls) {
      const res = await portalAuthedFetch(url);
      const body = await readPortalJsonBody(res);
      const kind = classifyPortalPollFailure(res.status, body);
      if (kind === "session_invalid") {
        sessionFails.current += 1;
        if (sessionFails.current >= 2) setHud("AUTH");
        return;
      }
      if (!res.ok) return;
    }
    sessionFails.current = 0;
    setHud("SYNC");
    router["refresh"]();
  }, [pathname, router]);

  useEffect(() => {
    portalSyncScheduler.setLane(lane);
  }, [lane]);

  useEffect(() => {
    portalSyncScheduler.registerPortalPoll(lane === "portal" ? portalTick : null);
  }, [lane, portalTick]);

  useEffect(() => {
    const ms = lane === "ledger" ? LEDGER_POLL_MS : PORTAL_POLL_MS;
    const id = window.setInterval(() => {
      void portalSyncScheduler.runDueTicks();
    }, ms);
    return () => window.clearInterval(id);
  }, [lane, portalTick]);

  useEffect(() => {
    const onVis = () => {
      const hidden = document.visibilityState === "hidden";
      portalSyncScheduler.setPaused(hidden);
      setHud(hidden ? "PAUSE" : null);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const onResync = () => {
      if (!portalIsDirty()) router["refresh"]();
    };
    window.addEventListener(PORTAL_LIVE_RESYNC_EVENT, onResync);
    return () => window.removeEventListener(PORTAL_LIVE_RESYNC_EVENT, onResync);
  }, [router]);

  return (
    <>
      <div className="pointer-events-none absolute right-4 top-[4.5rem] z-50 hidden sm:block">
        <PortalSyncMicroHud code={hud} />
      </div>
      {children}
    </>
  );
}