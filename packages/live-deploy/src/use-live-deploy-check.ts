"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const VERSION_PATH = "/api/live-deploy/version";
const POLL_MS = 90_000;
const SNOOZE_MS = 10 * 60_000;
const CHUNK_ERROR =
  /Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module|ChunkLoadError/i;

export type LiveDeployCheckState = {
  updateAvailable: boolean;
  snooze: () => void;
  dismissChunkPrompt: () => void;
  chunkStale: boolean;
};

export function useLiveDeployCheck(
  bootBuildId: string | undefined,
  enabled: boolean,
): LiveDeployCheckState {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [chunkStale, setChunkStale] = useState(false);
  const promptedRef = useRef(false);
  const snoozedUntilRef = useRef(0);

  const check = useCallback(async () => {
    if (!enabled || !bootBuildId || promptedRef.current) return;
    if (Date.now() < snoozedUntilRef.current) return;
    try {
      const res = await fetch(VERSION_PATH, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { buildId?: string };
      if (data.buildId && data.buildId !== bootBuildId) {
        promptedRef.current = true;
        setUpdateAvailable(true);
      }
    } catch {
      /* retry au prochain tick */
    }
  }, [bootBuildId, enabled]);

  useEffect(() => {
    if (!enabled || !bootBuildId) return;

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };

    const interval = window.setInterval(() => void check(), POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", () => void check());
    const t = window.setTimeout(() => void check(), 2_000);

    const onError = (event: ErrorEvent) => {
      const msg = event.message ?? "";
      if (!CHUNK_ERROR.test(msg)) return;
      if (sessionStorage.getItem("live-deploy-chunk-reload") === "1") {
        setChunkStale(true);
        promptedRef.current = true;
        setUpdateAvailable(true);
        return;
      }
      sessionStorage.setItem("live-deploy-chunk-reload", "1");
      window.location.reload();
    };

    window.addEventListener("error", onError);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("error", onError);
    };
  }, [bootBuildId, check, enabled]);

  const snooze = useCallback(() => {
    snoozedUntilRef.current = Date.now() + SNOOZE_MS;
    setUpdateAvailable(false);
    promptedRef.current = false;
  }, []);

  const dismissChunkPrompt = useCallback(() => {
    setChunkStale(false);
  }, []);

  return { updateAvailable, snooze, dismissChunkPrompt, chunkStale };
}