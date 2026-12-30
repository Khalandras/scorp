"use client";

import { useReducedMotion } from "@/lib/use-reduced-motion";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "scorp-portal-motion-pref";

type PortalShellMotionContextValue = {
  skipPortalMotion: boolean;
  userMotionEnabled: boolean;
  setUserMotionEnabled: (enabled: boolean) => void;
  effectiveSkipMotion: boolean;
};

const PortalShellMotionContext = createContext<PortalShellMotionContextValue>({
  skipPortalMotion: false,
  userMotionEnabled: true,
  setUserMotionEnabled: () => {},
  effectiveSkipMotion: false,
});

export function PortalShellMotionProvider({
  skipPortalMotion,
  children,
}: {
  skipPortalMotion: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [userMotionEnabled, setUserMotionEnabledState] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === "0") setUserMotionEnabledState(false);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  const setUserMotionEnabled = useCallback((enabled: boolean) => {
    setUserMotionEnabledState(enabled);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, []);

  const effectiveSkipMotion =
    skipPortalMotion || reduced || (hydrated && !userMotionEnabled);

  const value = useMemo(
    () => ({
      skipPortalMotion,
      userMotionEnabled: hydrated ? userMotionEnabled : true,
      setUserMotionEnabled,
      effectiveSkipMotion,
    }),
    [
      skipPortalMotion,
      userMotionEnabled,
      setUserMotionEnabled,
      effectiveSkipMotion,
      hydrated,
    ],
  );

  return (
    <PortalShellMotionContext.Provider value={value}>{children}</PortalShellMotionContext.Provider>
  );
}

export function usePortalShellSkipMotion(): boolean {
  return useContext(PortalShellMotionContext).effectiveSkipMotion;
}

export function usePortalShellMotionPrefs() {
  const ctx = useContext(PortalShellMotionContext);
  return {
    userMotionEnabled: ctx.userMotionEnabled,
    setUserMotionEnabled: ctx.setUserMotionEnabled,
    effectiveSkipMotion: ctx.effectiveSkipMotion,
  };
}