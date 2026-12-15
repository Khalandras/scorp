"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export const SCORP_TABLET_ASSIST_STORAGE_KEY = "scorp-tablet-assist";

type TabletAssistContextValue = {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
};

const TabletAssistContext = createContext<TabletAssistContextValue | null>(null);

export function usePortalTabletAssist() {
  const ctx = useContext(TabletAssistContext);
  if (!ctx) {
    throw new Error("usePortalTabletAssist doit être utilisé sous PortalTabletAssistProvider");
  }
  return ctx;
}

export function PortalTabletAssistProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      setEnabledState(localStorage.getItem(SCORP_TABLET_ASSIST_STORAGE_KEY) === "1");
    } catch {
      setEnabledState(false);
    }
    setHydrated(true);
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      localStorage.setItem(SCORP_TABLET_ASSIST_STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* stockage local indisponible */
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("scorp-tablet-assist", enabled);
    return () => {
      document.documentElement.classList.remove("scorp-tablet-assist");
    };
  }, [enabled, hydrated]);

  useEffect(() => {
    const isField = (el: Element | null) =>
      el instanceof HTMLElement &&
      el.matches("input, textarea, select, [contenteditable='true']");

    const onFocusIn = (e: FocusEvent) => {
      if (!isField(e.target as Element)) return;
      document.documentElement.classList.add("scorp-tablet-assist-keyboard");
    };

    const onFocusOut = () => {
      window.requestAnimationFrame(() => {
        if (isField(document.activeElement)) return;
        document.documentElement.classList.remove("scorp-tablet-assist-keyboard");
      });
    };

    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);
    return () => {
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
      document.documentElement.classList.remove("scorp-tablet-assist-keyboard");
    };
  }, []);

  return (
    <TabletAssistContext.Provider value={{ enabled, setEnabled }}>
      {children}
    </TabletAssistContext.Provider>
  );
}