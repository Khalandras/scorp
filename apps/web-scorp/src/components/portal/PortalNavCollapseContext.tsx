"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

const STORAGE_KEY = "portal_nav_collapsed";

type PortalNavCollapseContextValue = {
  collapsed: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (v: boolean) => void;
};

const PortalNavCollapseContext = createContext<PortalNavCollapseContextValue | null>(null);

export function PortalNavCollapseProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsedState] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "1" || stored === "0") {
        setCollapsedState(stored === "1");
      } else if (typeof window !== "undefined" && window.innerWidth <= 1280) {
        setCollapsedState(true);
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  const setCollapsed = useCallback((v: boolean) => {
    setCollapsedState(v);
    try {
      localStorage.setItem(STORAGE_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsedState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const value: PortalNavCollapseContextValue = {
    collapsed: hydrated ? collapsed : false,
    toggleCollapsed,
    setCollapsed,
  };

  return (
    <PortalNavCollapseContext.Provider value={value}>{children}</PortalNavCollapseContext.Provider>
  );
}

export function usePortalNavCollapse(): PortalNavCollapseContextValue {
  const ctx = useContext(PortalNavCollapseContext);
  if (!ctx) {
    return {
      collapsed: false,
      toggleCollapsed: () => {},
      setCollapsed: () => {},
    };
  }
  return ctx;
}