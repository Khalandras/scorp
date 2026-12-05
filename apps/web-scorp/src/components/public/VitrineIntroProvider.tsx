"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  hasIntroForceReplay,
  hasIntroPlayed,
  INTRO_MS,
  isHomePath,
  markIntroPlayed,
  readoutPhaseActive,
  shellClassForPhase,
  type VitrineIntroPhase,
} from "@/lib/vitrine-intro";
import { useReducedMotion } from "@/lib/use-reduced-motion";

type VitrineIntroContextValue = {
  phase: VitrineIntroPhase;
  isIntroActive: boolean;
  introEnabled: boolean;
  forceReplay: boolean;
  shellClass: string;
  readoutPhaseActive: boolean;
};

const VitrineIntroContext = createContext<VitrineIntroContextValue | null>(null);

export function useVitrineIntro(): VitrineIntroContextValue {
  const ctx = useContext(VitrineIntroContext);
  if (!ctx) {
    return {
      phase: "off",
      isIntroActive: false,
      introEnabled: false,
      forceReplay: false,
      shellClass: "",
      readoutPhaseActive: false,
    };
  }
  return ctx;
}

export function VitrineIntroProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<VitrineIntroPhase>("off");
  const [introEnabled, setIntroEnabled] = useState(false);
  const [forceReplay, setForceReplay] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    clearTimers();
    if (!isHomePath(pathname) || reduce) {
      setPhase("off");
      setIntroEnabled(false);
      setForceReplay(false);
      return;
    }

    const search = typeof window !== "undefined" ? window.location.search : "";
    const force = hasIntroForceReplay(search);
    setForceReplay(force);

    if (!force && hasIntroPlayed()) {
      setPhase("off");
      setIntroEnabled(false);
      return;
    }

    setIntroEnabled(true);
    setPhase("sync");

    const schedule = (next: VitrineIntroPhase, ms: number) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase(next);
        }, ms),
      );
    };

    schedule("handshake", INTRO_MS.handshake);
    schedule("reveal", INTRO_MS.reveal);
    schedule("online", INTRO_MS.online);
    schedule("off", INTRO_MS.off);

    timersRef.current.push(
      window.setTimeout(() => {
        if (!force) markIntroPlayed();
        setIntroEnabled(false);
      }, INTRO_MS.off),
    );

    return clearTimers;
  }, [pathname, reduce, clearTimers]);

  const value = useMemo(
    (): VitrineIntroContextValue => ({
      phase,
      isIntroActive: phase !== "off",
      introEnabled,
      forceReplay,
      shellClass: shellClassForPhase(phase),
      readoutPhaseActive: readoutPhaseActive(phase),
    }),
    [phase, introEnabled, forceReplay],
  );

  return <VitrineIntroContext.Provider value={value}>{children}</VitrineIntroContext.Provider>;
}
