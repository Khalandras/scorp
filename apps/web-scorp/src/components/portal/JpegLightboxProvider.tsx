"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { JpegLightboxModal } from "@/components/portal/JpegLightboxModal";

type LightboxState = {
  pages: { src: string; label?: string }[];
  startIndex?: number;
};

const Ctx = createContext<((s: LightboxState) => void) | null>(null);

export function useJpegLightbox() {
  const open = useContext(Ctx);
  return {
    openJpegLightbox: (pages: { src: string; label?: string }[], startIndex = 0) => {
      open?.({ pages, startIndex });
    },
  };
}

export function JpegLightboxProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LightboxState | null>(null);
  const open = useCallback((s: LightboxState) => setState(s), []);
  const close = useCallback(() => setState(null), []);

  return (
    <Ctx.Provider value={open}>
      {children}
      <JpegLightboxModal
        pages={state?.pages ?? []}
        open={Boolean(state?.pages.length)}
        startIndex={state?.startIndex}
        onClose={close}
      />
    </Ctx.Provider>
  );
}