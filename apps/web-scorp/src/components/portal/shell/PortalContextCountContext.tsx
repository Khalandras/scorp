"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const PortalContextCountContext = createContext<{
  count: number | null;
  setCount: (n: number | null) => void;
}>({ count: null, setCount: () => {} });

export function PortalContextCountProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState<number | null>(null);
  return (
    <PortalContextCountContext.Provider value={{ count, setCount }}>
      {children}
    </PortalContextCountContext.Provider>
  );
}

export function usePortalContextCount(): number | null {
  return useContext(PortalContextCountContext).count;
}

export function useSetPortalContextCount(): (n: number | null) => void {
  return useContext(PortalContextCountContext).setCount;
}